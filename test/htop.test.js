// htop card: the repo -> process mapping is a pure function, tested here without GitHub.
import assert from "node:assert/strict";
import { test } from "node:test";

import { buildHtopModel, buildHtopScreen, formatAge, formatKib, formatUptime, generateHtopSvg, resolveLineCount } from "../src/htop.js";
import { HTOP_COLS } from "../src/htopGrid.js";

const NOW = Date.parse("2026-11-10T12:00:00Z");
const daysAgo = (days) => new Date(NOW - days * 86400000).toISOString();

const PROFILE = { login: "octo", created_at: daysAgo(400.5) };

const repo = (name, extra = {}) => ({
  name,
  full_name: `octo/${name}`,
  owner: { login: "octo" },
  fork: false,
  archived: false,
  language: "JavaScript",
  stargazers_count: 0,
  forks_count: 0,
  size: 100,
  created_at: daysAgo(100),
  pushed_at: daysAgo(30),
  ...extra
});

const REPOS = [
  repo("api", { language: "TypeScript", stargazers_count: 30, size: 2000, created_at: daysAgo(300), pushed_at: daysAgo(1) }),
  repo("web", { stargazers_count: 10, forks_count: 4, created_at: daysAgo(200), pushed_at: daysAgo(3) }),
  repo("old", { language: "Python", archived: true, created_at: daysAgo(900), pushed_at: daysAgo(500) }),
  repo("dotfiles", { language: null, created_at: daysAgo(50), pushed_at: daysAgo(20) }),
  repo("upstream-fork", { fork: true, size: 5000, created_at: daysAgo(10), pushed_at: daysAgo(2) })
];

const event = (name, days, type = "PushEvent") => ({ type, repo: { name }, created_at: daysAgo(days) });
const EVENTS = [
  event("octo/web", 0.5), event("octo/web", 2), event("octo/web", 3, "PullRequestEvent"),
  event("octo/api", 0.2),
  event("octo/upstream-fork", 2),
  event("someone/else", 20, "IssueCommentEvent")
];

const model = (options = {}, data = {}) => buildHtopModel({ profile: PROFILE, repos: REPOS, events: EVENTS, ...data }, { now: NOW, ...options });

test("repos become processes sorted by share of recent activity", () => {
  const { rows } = model();
  assert.deepEqual(rows.map((r) => r.name), ["web", "api", "dotfiles", "old"]);
  const web = rows[0];
  assert.equal(web.events, 3);
  assert.equal(web.cpu, 50); // 3 of 6 public events
  assert.equal(rows[1].cpu.toFixed(1), "16.7");
  // No activity: ties fall back to the most recent push.
  assert.equal(rows[2].cpu, 0);
});

test("columns map to repo fields", () => {
  const rows = Object.fromEntries(model().rows.map((r) => [r.name, r]));
  // PID = creation order over every owned repo, forks included (oldest is PID 1).
  assert.deepEqual([rows.old.pid, rows.api.pid, rows.web.pid, rows.dotfiles.pid], [1, 2, 3, 4]);
  assert.equal(rows.api.virt, 2000);
  assert.equal(rows.api.res, 30);
  assert.equal(rows.web.shr, 4);
  assert.equal(rows.api.mem, 75); // 30 of 40 stars
  assert.equal(rows.web.mem, 25);
  assert.equal(rows.dotfiles.language, "");
  assert.equal(rows.api.uptimeMs, 300 * 86400000);
  assert.equal(rows.old.ni, 19);
  assert.equal(rows.api.ni, 0);
});

test("state is R for a push in the last 7 days, S otherwise, Z when archived", () => {
  const rows = Object.fromEntries(model().rows.map((r) => [r.name, r.state]));
  assert.deepEqual(rows, { web: "R", api: "R", dotfiles: "S", old: "Z" });
});

test("header meters: language mix, tasks, threads, load and uptime", () => {
  const m = model();
  assert.deepEqual(m.languages.map((l) => [l.name, l.repos]), [["JavaScript", 1], ["Python", 1], ["TypeScript", 1]]);
  assert.equal(m.tasks, 4);
  assert.equal(m.threads, 1); // the fork
  assert.equal(m.running, 2);
  assert.equal(m.stars, 40);
  assert.deepEqual(m.load.map((n) => n.toFixed(2)), ["2.00", "0.71", "0.20"]); // events/day over 1, 7, 30 days
  assert.equal(formatUptime(m.uptimeMs), "400 days, 12:00:00");
  assert.deepEqual(m.mem, { used: 2000 + 100 + 100 + 100, total: 2300 });
  assert.deepEqual(m.swap, { used: 5000, total: 7300 });
});

test("lines= picks the row count (3-15, default 8)", () => {
  assert.equal(resolveLineCount(undefined), 8);
  assert.equal(resolveLineCount("1"), 3);
  assert.equal(resolveLineCount("99"), 15);
  assert.equal(resolveLineCount("5"), 5);
  const many = Array.from({ length: 20 }, (_, i) => repo(`r${i}`));
  assert.equal(model({}, { repos: many }).rows.length, 8);
  assert.equal(model({ lines: 3 }, { repos: many }).rows.length, 3);
  assert.equal(model({ lines: 50 }, { repos: many }).rows.length, 15);
});

test("exclude= drops repos from the table, the meters and the activity", () => {
  const m = model({ excludeRepos: ["web", "Upstream-Fork"] });
  assert.deepEqual(m.rows.map((r) => r.name), ["api", "dotfiles", "old"]);
  assert.equal(m.rows[0].cpu.toFixed(1), "50.0"); // api: 1 of the 2 remaining events
  assert.equal(m.threads, 0);
  assert.equal(m.stars, 30);
  // PIDs don't move when something is excluded.
  assert.equal(m.rows.find((r) => r.name === "old").pid, 1);
});

test("no events or no stars: everything idles at 0.0 instead of dividing by zero", () => {
  const m = model({}, { events: [], repos: REPOS.map((r) => ({ ...r, stargazers_count: 0 })) });
  assert.ok(m.rows.every((r) => r.cpu === 0 && r.mem === 0));
  assert.deepEqual(m.load, [0, 0, 0]);
  // Sorted by most recent push.
  assert.deepEqual(m.rows.map((r) => r.name), ["api", "web", "dotfiles", "old"]);
});

test("htop number formats", () => {
  assert.equal(formatKib(1040), "1040");
  assert.equal(formatKib(99999), "99999");
  assert.equal(formatKib(189517), "185M");
  assert.equal(formatKib(5 * 1048576), "5.0G");
  assert.equal(formatAge(0), "0d00h");
  assert.equal(formatAge((238 * 24 + 19) * 3600000 + 5000), "238d19h");
  assert.equal(formatUptime(3723000), "01:02:03");
  assert.equal(formatUptime(86400000 + 1000), "1 day, 00:00:01");
});

test("every screen line is exactly as wide as the grid", () => {
  for (const data of [{}, { events: [] }, { repos: [] }, { repos: [repo("a".repeat(80), { language: "Jupyter Notebook" })] }]) {
    const screen = buildHtopScreen(model({}, data));
    for (const line of screen.lines) {
      assert.equal(line.reduce((n, s) => n + [...s.text].length, 0), HTOP_COLS);
    }
  }
  const empty = buildHtopScreen(model({}, { repos: [] }));
  assert.ok(empty.lines.some((line) => line.some((s) => s.text.includes("no repositories"))));
});

test("the screen has the htop header, process table and F-key bar", () => {
  const screen = buildHtopScreen(model());
  const text = screen.lines.map((line) => line.map((s) => s.text).join(""));
  assert.match(text[0], /^JavaScript\[\|+ +33\.3%\] {2}Tasks: 4, 1 thr; 2 running/);
  assert.match(text.join("\n"), /Load average: 2\.00 0\.71 0\.20/);
  assert.match(text.join("\n"), /Uptime: 400 days, 12:00:00/);
  const head = text.findIndex((line) => line.includes("PID USER"));
  assert.match(text[head], /PID USER {6}PRI {2}NI {2}VIRT {3}RES {3}SHR S {2}CPU% MEM% {4}TIME\+ {2}Command/);
  assert.match(text[head + 1], /^ {6}3 octo {7}20 {3}0 {3}100 {4}10 {5}4 R {2}50\.0 25\.0 {2}200d00h {2}web JavaScript/);
  assert.match(text.at(-1), /^F1Help {2}F2Setup F3SearchF4FilterF5Tree {2}F6SortByF7Nice -F8Nice \+F9Kill {2}F10Quit/);
});

test("the card survives a failing events endpoint and reports unknown users", async (t) => {
  const repos = REPOS.map((r) => ({ ...r }));
  t.mock.method(globalThis, "fetch", async (url) => {
    const href = String(url);
    if (href.endsWith("/users/octo")) return Response.json(PROFILE);
    if (href.includes("/users/octo/repos")) return Response.json(repos);
    if (href.includes("/events/")) return new Response("{}", { status: 500 });
    return new Response("{}", { status: 404 });
  });
  const svg = await generateHtopSvg("mac", "octo", { lines: 3 });
  assert.match(svg, /^<\?xml/);
  assert.match(svg, /htop -u octo/);
  assert.match(svg, /Tasks: <\/tspan>/);
  assert.equal((svg.match(/class="line-htop"/g) ?? []).length, buildHtopScreen(buildHtopModel({ profile: PROFILE, repos, events: [] }, { lines: 3 })).lines.length);
  await assert.rejects(generateHtopSvg("mac", "nobody", {}), /user not found/);
});
