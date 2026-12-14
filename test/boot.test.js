import "./helpers/env.js";
import assert from "node:assert/strict";
import { mock, test } from "node:test";

import { isBoot } from "../src/themes.js";
import { generateErrorSvg } from "../src/errorCard.js";
import { freezeAnimation } from "../src/renderer.js";
import { STATIC_CSS, consoleCard, fitCols } from "../src/boot/kit.js";
import { columnWidth } from "../src/constants.js";

test("isBoot recognises only the boot theme", () => {
  assert.equal(isBoot("boot"), true);
  assert.equal(isBoot("mac"), false);
});

test("boot error card is a kernel panic", () => {
  const svg = generateErrorSvg("boot", { user: "seuthootDev", type: "stats", message: "GitHub API rate limit exceeded." });
  assert.match(svg, /Kernel panic - not syncing:/);
  assert.match(svg, /GitHub API rate limit exceeded/);
  assert.match(svg, /---\[ end Kernel panic/);
  assert.match(svg, /Comm: stats-card/);
});

test("boot error card wraps a long CJK message and ends the last of 4 lines in an ellipsis", () => {
  const svg = generateErrorSvg("boot", { user: "u", type: "stats", message: "한".repeat(200) });
  const rows = svg.split("\n").filter((l) => l.startsWith("<text") && /한/.test(l));
  assert.equal(rows.length, 4);
  assert.match(rows[0], /Kernel panic - not syncing: <\/tspan><tspan[^>]*>한+<\/tspan>/);
  assert.match(rows[3], /한+…<\/tspan>/);
  assert.doesNotMatch(rows.join(""), /한{100}/);
});

test("animate=0 swaps in the boot static rules", () => {
  const svg = generateErrorSvg("boot", { user: "u", type: "stats", message: "x" });
  const count = (text) => text.split(STATIC_CSS).length - 1;
  assert.equal(count(freezeAnimation(svg)), count(svg) + 1);
});

test("consoleCard scales the outer size but keeps the viewBox", () => {
  const svg = consoleCard({ lines: [[["x"]]], width: 400, scale: 2, title: "t", label: "l" });
  assert.match(svg, /width="800"/);
  assert.match(svg, /viewBox="0 0 400 /);
});

test("consoleCard staggers lines, runs draw blocks and adds a cursor", () => {
  const svg = consoleCard({
    lines: [[["a"]], { h: 20, draw: (y, d) => `<rect class="bt-in" data-y="${y}" data-d="${d}"/>` }, [["b"]]],
    width: 400, title: "t", label: "l", cursor: true
  });
  assert.match(svg, /animation-delay:0\.23s/);
  assert.match(svg, /data-y="36"/);
  assert.match(svg, /class="bt-cur"/);
});

test("fitCols truncates wide characters by columns", () => {
  assert.equal(fitCols("abcdef", 4), "abc…");
  assert.equal(fitCols("한한한", 5), "한한…");
});

test("boot streak card reports an inactive unit when the streak is 0", async () => {
  const { renderBootStreak } = await import("../src/boot/streak.js");
  const base = { totalContributions: 40, longestStreak: 9, longestRange: { start: "2026-01-01", end: "2026-01-09" }, totalRange: { start: "2025-12-14", end: "2026-12-13" } };
  const idle = renderBootStreak({ contributions: {}, streak: { ...base, currentStreak: 0, currentRange: null } }, { githubId: "u" });
  assert.match(idle, /inactive \(dead\)/);
  assert.doesNotMatch(idle, /active \(running\)/);
  const live = renderBootStreak({ contributions: { "2026-12-13": 3 }, streak: { ...base, currentStreak: 23, currentRange: { start: "2026-11-21", end: "2026-12-13" } } }, { githubId: "u" });
  assert.match(live, /up <\/tspan><tspan[^>]*>23 days/);
  assert.match(live, /active \(running\)/);
  assert.match(live, /Today: 3 contributions/);
});

const textLines = (svg) => [...svg.matchAll(/<text [^>]*>(.*?)<\/text>/g)].map((m) => [...m[1].matchAll(/<tspan[^>]*>(.*?)<\/tspan>/g)].map((t) => t[1]).join("") || m[1]);
const CARD_COLS = Math.floor((720 - 2 * 16) / 7.8);
const fits = (svg) => textLines(svg).every((l) => fitCols(l, CARD_COLS) === l);

test("boot top-lang draws exactly one CPU line per row it is given", async () => {
  const { renderBootTopLang } = await import("../src/boot/topLang.js");
  const rows = ["A", "B", "C", "D", "E"].map((language, i) => ({ language, pct: 50 - i * 10, color: "#123456" }));
  for (const n of [1, 3, 5]) {
    const svg = renderBootTopLang({ login: "u", rows: rows.slice(0, n) }, { githubId: "u", repoCount: 9 });
    assert.equal(svg.match(/CPU\d+: /g).length, n);
    assert.match(svg, new RegExp(`${n} language${n === 1 ? "" : "s"}`));
    assert.equal(svg.match(/<rect x="[\d.]+" y="[\d.]+" width="[\d.]+" height="10"/g).length, n);
  }
});

test("boot top-lang with no rows shows the empty-state line instead of CPUs", async () => {
  const { renderBootTopLang } = await import("../src/boot/topLang.js");
  const svg = renderBootTopLang({ login: "u", rows: [], emptyLines: ["No language data found", "Push some code."] }, { githubId: "u" });
  assert.match(svg, /No language data found/);
  assert.match(svg, /Push some code\./);
  assert.doesNotMatch(svg, /CPU\d+: /);
  assert.match(svg, /0 languages/);
});

test("boot top-lang truncates long and CJK language names by columns", async () => {
  const { renderBootTopLang } = await import("../src/boot/topLang.js");
  const rows = [{ language: "VeryLongLanguageNameThatOverflows", pct: 60, color: "#fff" }, { language: "한".repeat(30), pct: 40, color: "#fff" }];
  const svg = renderBootTopLang({ login: "u", rows }, { githubId: "u", repoCount: 2 });
  assert.match(svg, /VeryLongLa…/);
  assert.match(svg, /한{5}…/);
  assert.doesNotMatch(svg, /한{6}/);
  assert.doesNotMatch(svg, /OverflowS|Overflows/);
  assert.ok(fits(svg));
});

test("boot stats truncates a long or CJK name and user within the column budget", async () => {
  const { renderBootStats } = await import("../src/boot/stats.js");
  for (const name of ["x".repeat(200), "한".repeat(200)]) {
    const svg = renderBootStats({ login: "u".repeat(60), name, totalStars: 1 }, { githubId: "u" });
    assert.match(svg, /DMI: [^\n]*…/);
    assert.ok(fits(svg), name.slice(0, 3));
  }
  const svg = renderBootStats({ login: "한".repeat(80), name: "n" }, { githubId: "u" });
  assert.match(svg, /\/home\/한+…/);
  assert.ok(fits(svg));
});

test("boot stats flags partial data with a warn line", async () => {
  const { renderBootStats } = await import("../src/boot/stats.js");
  const partial = renderBootStats({ login: "u", partial: true }, { githubId: "u" });
  assert.match(partial, /some GitHub data was unavailable/);
  assert.match(partial, /#f5c542/);
  assert.doesNotMatch(renderBootStats({ login: "u" }, { githubId: "u" }), /unavailable/);
});

const GRAPH_RAMP = ["#1a1f1a", "#0e4429", "#006d32", "#26a641", "#39d353"];

async function graphInput(counts = {}) {
  const { NUM_WEEKS, addDays, toIsoDate } = await import("../src/constants.js");
  const firstSunday = new Date(2025, 11, 14);
  const today = addDays(firstSunday, NUM_WEEKS * 7 - 1);
  const contributions = {};
  for (const [offset, count] of Object.entries(counts)) contributions[toIsoDate(addDays(firstSunday, Number(offset)))] = count;
  const total = Object.values(contributions).reduce((a, b) => a + b, 0);
  return { NUM_WEEKS, input: { contributions, total, firstSunday, today } };
}

test("boot graph draws one hoverable bt-in rect per day with the level ramp", async () => {
  const { renderBootGraph } = await import("../src/boot/graph.js");
  const { NUM_WEEKS, input } = await graphInput({ 0: 1, 1: 10, 2: 20, 3: 30, 4: 40 });
  const svg = renderBootGraph(input, { githubId: "u" });
  const cells = svg.match(/<rect class="bt-in"[^>]*><title>[^<]*<\/title><\/rect>/g);
  assert.equal(cells.length, NUM_WEEKS * 7);
  for (const color of GRAPH_RAMP) assert.ok(svg.includes(`fill="${color}"`), color);
  assert.match(svg, /<title>2025-12-14 \(Sun\) — 1 contribution<\/title>/);
  assert.match(svg, /<title>2025-12-15 \(Mon\) — 10 contributions<\/title>/);
  assert.match(svg, /<title>2025-12-21 \(Sun\) — No contributions<\/title>/);
  assert.match(svg, /contrib: 101 contributions, busiest day 40 \(Dec 18\), 0 bad blocks/);
  assert.match(svg, /Finished/);
  for (const label of ["Mon", "Wed", "Fri"]) assert.match(svg, new RegExp(`font-size="10"[^>]*>${label}<`));
  assert.ok(fits(svg));
});

test("boot graph reveals columns left to right at 0.012 s per week", async () => {
  const { renderBootGraph } = await import("../src/boot/graph.js");
  const { input } = await graphInput();
  const svg = renderBootGraph(input, { githubId: "u" });
  const delays = [...svg.matchAll(/<rect class="bt-in" style="animation-delay:([\d.]+)s" x="([\d.]+)"/g)].map((m) => [Number(m[1]), Number(m[2])]);
  const first = delays.find(([, x]) => x === delays[0][1])[0];
  const last = delays.at(-1)[0];
  assert.ok(Math.abs(last - first - 51 * 0.012) < 0.002, `${last} ${first}`);
});

test("boot graph with no contributions still reports 0 contributions", async () => {
  const { renderBootGraph } = await import("../src/boot/graph.js");
  const { input } = await graphInput();
  const svg = renderBootGraph(input, { githubId: "u" });
  assert.match(svg, /contrib: 0 contributions, 0 bad blocks/);
  assert.doesNotMatch(svg, /busiest/);
  assert.ok(!svg.includes('fill="#0e4429"'));
});

test("boot repo card is a systemctl status block with a 52-bar activity strip", async () => {
  const { renderBootRepo } = await import("../src/boot/repo.js");
  const activity = Array.from({ length: 52 }, (_, i) => (i === 10 ? 20 : i % 3));
  const svg = renderBootRepo({
    fullName: "o/terminal-shields", name: "terminal-shields", description: "Terminal-style README badges",
    language: "JavaScript", languageColor: "#f1e05a", license: "MIT", branch: "main", release: "v1.0.0 (2mo ago)",
    pushed: "3d ago", pushedAt: "2026-12-11T10:05:00Z", createdAt: "2026-10-02T00:00:00Z", created: "2mo ago", isPrivate: false,
    stars: 1204, forks: 12, watchers: 4, openIssues: 1, topics: ["badges", "svg"], activity
  }, {});
  const lines = textLines(svg).join("\n");
  assert.match(lines, /\$ systemctl status terminal-shields/);
  assert.match(lines, /● terminal-shields\.service - Terminal-style README badges/);
  assert.match(lines, /Loaded: loaded \(github\.com\/o\/terminal-shields; public\)/);
  assert.match(lines, /Active: active \(running\) since 2026-10-02; 2mo ago/);
  assert.match(lines, /Language: JavaScript\s+License: MIT\s+Branch: main\s+Release: v1\.0\.0/);
  assert.match(lines, /Stars: 1,204\s+Forks: 12\s+Watchers: 4\s+Open issues: 1/);
  assert.match(lines, /Topics: badges, svg/);
  assert.match(lines, /Activity:/);
  assert.match(lines, /Latest release v1\.0\.0/);
  const bars = svg.match(/<rect class="bt-in"[^>]*width="4" height="([\d.]+)"/g);
  assert.equal(bars.length, 52);
  const heights = bars.map((b) => Number(b.match(/height="([\d.]+)"/)[1]));
  assert.equal(Math.max(...heights), 14);
  assert.equal(Math.min(...heights), 2);
  assert.ok(fits(svg));
});

test("boot repo card handles archived, private, empty and long/CJK data", async () => {
  const { renderBootRepo } = await import("../src/boot/repo.js");
  const svg = renderBootRepo({
    fullName: `${"한".repeat(40)}/${"x".repeat(80)}`, name: "x".repeat(80), description: "한".repeat(200),
    topics: ["t".repeat(100), "한".repeat(60)], archived: true, isPrivate: true, activity: null,
    branch: "b".repeat(100), license: "", release: "", pushed: "1y ago", pushedAt: "2025-01-02T00:00:00Z", createdAt: "2020-01-01T00:00:00Z", created: "5y ago"
  }, {});
  const lines = textLines(svg).join("\n");
  assert.match(lines, /inactive \(dead\)/);
  assert.match(lines, /private\)/);
  assert.match(lines, /…/);
  assert.match(lines, /Last push 1y ago/);
  assert.doesNotMatch(svg, /width="4" height=/);
  assert.match(lines, /Activity: .*computed/);
  assert.ok(fits(svg));
});

const CARD760_COLS = Math.floor((760 - 2 * 16) / 7.8);
const fits760 = (svg) => textLines(svg).every((l) => columnWidth(l) <= CARD760_COLS);

test("boot git-log lists one started unit per commit and honours the commit count", async () => {
  const { renderBootGitLog } = await import("../src/boot/gitLog.js");
  const date = new Date(Date.now() - 2 * 3600 * 1000).toISOString();
  const commits = [
    { sha: "f41d132", repoFullName: "u/terminal-shields", repoName: "terminal-shields", ownerLogin: "u", message: "fix: support CSS named colors", date },
    { sha: "fbcac53", repoFullName: "o/termtab", repoName: "termtab", ownerLogin: "o", message: "test: cover edge cases", date }
  ];
  const svg = renderBootGitLog(commits, { githubId: "u", lines: 8 });
  const lines = textLines(svg).join("\n");
  assert.match(lines, /Starting git-log\.service - Recent commits\.\.\./);
  assert.match(lines, /Started commit f41d132 fix: support CSS named colors\s+terminal-shields\s+2h/);
  assert.match(lines, /Started commit fbcac53 test: cover edge cases\s+o\/termtab\s+2h/);
  assert.equal(lines.match(/Started commit/g).length, 2);
  assert.match(lines, /Finished git-log\.service - 2 commits\./);
  assert.equal(renderBootGitLog(commits, { githubId: "u", lines: 1 }).match(/Started commit/g).length, 1);
  assert.ok(fits760(svg));
});

test("boot git-log with no commits finishes with 0 commits", async () => {
  const { renderBootGitLog } = await import("../src/boot/gitLog.js");
  const svg = renderBootGitLog([], { githubId: "u" });
  assert.match(textLines(svg).join("\n"), /Finished git-log\.service - 0 commits\./);
  assert.doesNotMatch(svg, /Started commit/);
});

test("boot git-log truncates CJK messages and long repo names within the column budget", async () => {
  const { renderBootGitLog } = await import("../src/boot/gitLog.js");
  const commits = [
    { sha: "abcdef0", repoFullName: `o/${"r".repeat(60)}`, repoName: "r".repeat(60), ownerLogin: "o", message: "한".repeat(35) + "漢".repeat(35), date: "2026-12-01T00:00:00Z" },
    { sha: "abcdef1", repoFullName: "u/x", repoName: "x", ownerLogin: "u", message: "😀 emoji ".repeat(20), date: null }
  ];
  const svg = renderBootGitLog(commits, { githubId: "u" });
  assert.match(svg, /…/);
  assert.doesNotMatch(svg, /한{35}/);
  assert.ok(fits760(svg));
  // Every commit line has the same width, so the repo and age columns line up.
  const rows = textLines(svg).filter((l) => l.includes("Started commit")).map(columnWidth);
  assert.equal(new Set(rows).size, 1);
});

const ITEM = (over) => ({ number: 7, kind: "PR", state: "open", repoFullName: "o/r", repoName: "r", ownerLogin: "o", title: "A title", date: "2026-12-01T00:00:00Z", ...over });

test("boot pr-issue maps item state to the unit result tag", async () => {
  const { renderBootPrIssue } = await import("../src/boot/prIssue.js");
  const items = [
    ITEM({ number: 1, state: "merged", title: "merged one" }),
    ITEM({ number: 2, state: "open", title: "open one" }),
    ITEM({ number: 3, state: "draft", title: "draft one" }),
    ITEM({ number: 4, state: "closed", title: "closed one", kind: "issue" })
  ];
  const svg = renderBootPrIssue(items, { githubId: "u" });
  const rows = textLines(svg);
  const row = (title) => rows.find((l) => l.includes(title));
  assert.match(row("merged one"), /^\[  OK  \] PR\s+#1\s+merged\s+merged one\s+o\/r$/);
  assert.match(row("open one"), /^\[ WAIT \] PR\s+#2\s+open\s+open one/);
  assert.match(row("draft one"), /^\[ WAIT \] PR\s+#3\s+draft\s+draft one/);
  assert.match(row("closed one"), /^\[FAILED\] ISSUE\s+#4\s+closed\s+closed one/);
  assert.match(rows.join("\n"), /Starting pr-issue\.service - Pull requests &amp; issues\.\.\./);
  assert.ok(fits760(svg));
});

test("boot pr-issue shows an empty state and honours the line count", async () => {
  const { renderBootPrIssue } = await import("../src/boot/prIssue.js");
  const none = renderBootPrIssue([], { githubId: "u" });
  assert.match(textLines(none).join("\n"), /No pull requests or issues found\./);
  assert.equal(textLines(none).filter((l) => /^\[/.test(l)).length, 0);
  const items = [1, 2, 3, 4].map((n) => ITEM({ number: n, title: `t${n}` }));
  const svg = renderBootPrIssue(items, { githubId: "u", lines: 3 });
  assert.equal(textLines(svg).filter((l) => l.startsWith("[ WAIT ]")).length, 3);
});

test("boot pr-issue truncates CJK titles and long repos within the column budget", async () => {
  const { renderBootPrIssue } = await import("../src/boot/prIssue.js");
  const items = [
    ITEM({ number: 123456, state: "merged", title: "한".repeat(80), repoFullName: `${"o".repeat(30)}/${"r".repeat(60)}`, ownerLogin: "o".repeat(30) }),
    ITEM({ number: 2, title: "😀 ".repeat(60) })
  ];
  const svg = renderBootPrIssue(items, { githubId: "u" });
  assert.match(svg, /…/);
  assert.doesNotMatch(svg, /한{40}/);
  assert.ok(fits760(svg));
});

// ---- htop and lang-history

const HNOW = Date.parse("2026-11-10T12:00:00Z");
const hdays = (d) => new Date(HNOW - d * 86400000).toISOString();
const HREPO = (name, extra = {}) => ({
  name, full_name: `octo/${name}`, owner: { login: "octo" }, fork: false, archived: false, language: "Go",
  stargazers_count: 3, forks_count: 0, size: 10, created_at: hdays(900), pushed_at: hdays(1), description: `desc of ${name}`, ...extra
});

async function htopModel(repos, events = [], opts = {}) {
  const { buildHtopModel } = await import("../src/htop.js");
  return buildHtopModel({ profile: { login: "octo", created_at: hdays(400) }, repos, events }, { now: HNOW, ...opts });
}

test("boot htop maps push age to the unit SUB state and active column", async () => {
  const { renderBootHtop } = await import("../src/boot/htop.js");
  const model = await htopModel([
    HREPO("fresh", { pushed_at: hdays(30) }), HREPO("steady", { pushed_at: hdays(31) }), HREPO("lazy", { pushed_at: hdays(365) }),
    HREPO("stale", { pushed_at: hdays(366) }), HREPO("shelved", { archived: true, pushed_at: hdays(1) })
  ]);
  const svg = renderBootHtop(model, { githubId: "octo" });
  const rows = textLines(svg);
  const row = (name) => rows.find((l) => l.includes(`${name}.repo`));
  assert.match(row("fresh"), /^● fresh\.repo\s+loaded\s+active\s+running\s+3\s+desc of fresh$/);
  assert.match(row("steady"), /loaded\s+active\s+idle\s/);
  assert.match(row("lazy"), /loaded\s+active\s+idle\s/);
  assert.match(row("stale"), /loaded\s+inactive\s+dead\s/);
  assert.match(row("shelved"), /loaded\s+inactive\s+dead\s/);
  assert.match(rows.join("\n"), /\$ systemctl list-units --type=repo/);
  assert.match(rows.find((l) => l.includes("UNIT")), /UNIT\s+LOAD\s+ACTIVE\s+SUB\s+★\s+DESCRIPTION/);
});

test("boot htop reuses the model's row order, load average and uptime", async () => {
  const { renderBootHtop } = await import("../src/boot/htop.js");
  const { formatUptime } = await import("../src/htop.js");
  const events = [{ type: "PushEvent", repo: { name: "octo/b" }, created_at: hdays(0.5) }, { type: "PushEvent", repo: { name: "octo/b" }, created_at: hdays(2) }];
  const model = await htopModel([HREPO("a"), HREPO("b")], events);
  assert.deepEqual(model.rows.map((r) => r.name), ["b", "a"]);
  const text = textLines(renderBootHtop(model, { githubId: "octo" }));
  const order = text.filter((l) => l.startsWith("● ")).map((l) => l.match(/^● (\w+)\.repo/)[1]);
  assert.deepEqual(order, ["b", "a"]);
  const footer = text.find((l) => l.includes("loaded units listed"));
  assert.match(footer, /^2 loaded units listed\./);
  assert.ok(footer.includes(`Load average: ${model.load.map((n) => n.toFixed(2)).join(" ")}`), footer);
  assert.ok(footer.includes(`up ${formatUptime(model.uptimeMs)}`), footer);
});

test("boot htop shows an empty state", async () => {
  const { renderBootHtop } = await import("../src/boot/htop.js");
  const svg = renderBootHtop(await htopModel([]), { githubId: "octo" });
  assert.match(textLines(svg).join("\n"), /0 loaded units listed\./);
  assert.match(textLines(svg).join("\n"), /No repositories found\./);
});

test("boot htop truncates long unit names, CJK descriptions and keeps columns aligned", async () => {
  const { renderBootHtop } = await import("../src/boot/htop.js");
  const model = await htopModel([
    HREPO("r".repeat(80), { description: "한".repeat(100) }), HREPO("short", { description: "漢".repeat(100) }), HREPO("한글저장소", { description: null })
  ]);
  const svg = renderBootHtop(model, { githubId: "octo" });
  assert.doesNotMatch(svg, /r{40}/);
  assert.doesNotMatch(svg, /한{40}/);
  assert.match(svg, /…/);
  const rows = textLines(svg).filter((l) => l.startsWith("● "));
  assert.equal(new Set(rows.map((l) => columnWidth(l.slice(0, l.indexOf("loaded"))))).size, 1);
  const wide = (svg.match(/viewBox="0 0 (\d+)/) ?? [])[1];
  const cols = Math.floor((Number(wide) - 32) / 7.8);
  assert.ok(textLines(svg).every((l) => columnWidth(l) <= cols));
});

const HIST = (year, byLanguage) => ({ year, byLanguage, total: Object.values(byLanguage).reduce((a, b) => a + b, 0) });
const withSegments = (row, legend) => {
  const segments = legend.map((l) => [l, row.byLanguage[l] ?? 0]);
  segments.push(["Other", row.total - segments.reduce((a, [, c]) => a + c, 0)]);
  return { ...row, segments: segments.filter(([, c]) => c > 0) };
};
const HLEGEND = ["Python", "TypeScript", "Java"];
const HROWS = [
  HIST(2024, { Python: 60, Java: 20, Go: 20 }), HIST(2025, { Python: 30, TypeScript: 50, Java: 10, Go: 10 }), HIST(2026, {})
].map((r) => withSegments(r, HLEGEND));
const HCOLORS = { Python: "#3572a5", TypeScript: "#3178c6", Java: "#b07219", Go: "#00add8" };

test("boot lang-history lists a boot per year with top and second language", async () => {
  const { renderBootLangHistory } = await import("../src/boot/langHistory.js");
  const model = { rows: HROWS, colors: HCOLORS, legend: HLEGEND, mover: { language: "TypeScript", delta: 50, since: 2024 }, yearCount: 3 };
  const svg = renderBootLangHistory(model, { githubId: "octo" });
  const rows = textLines(svg);
  assert.match(rows.join("\n"), /\$ journalctl --list-boots/);
  assert.match(rows.find((l) => l.includes("IDX")), /IDX\s+YEAR\s+TOP LANGUAGE\s+SECOND\s+SHARE/);
  assert.match(rows.find((l) => l.includes("2024")), /^\s*-2\s+2024\s+Python 60%\s+Go 20%\s*$/);
  assert.match(rows.find((l) => l.includes("2025")), /^\s*-1\s+2025\s+TypeScript 50%\s+Python 30%/);
  assert.match(rows.find((l) => l.includes("2026")), /^\s*0\s+2026\s+no commits/);
  assert.match(rows.join("\n"), /Biggest shift: TypeScript \+50% since 2024 \(boot -2 → 0\)/);
  // The stacked share bar is made of rects in the language colours.
  assert.match(svg, /<rect [^>]*fill="#3572a5"/);
  assert.match(svg, /<rect [^>]*fill="#3178c6"/);
});

test("boot lang-history omits the shift without a mover and handles no history", async () => {
  const { renderBootLangHistory } = await import("../src/boot/langHistory.js");
  const none = renderBootLangHistory({ rows: [], colors: {}, legend: [], mover: null, yearCount: 3 }, { githubId: "octo" });
  assert.match(textLines(none).join("\n"), /No commit history found\./);
  const still = renderBootLangHistory({ rows: HROWS.slice(0, 1), colors: HCOLORS, legend: HLEGEND, mover: null, yearCount: 3 }, { githubId: "octo" });
  assert.doesNotMatch(textLines(still).join("\n"), /Biggest shift/);
});

test("boot lang-history truncates long and CJK language names within the column budget", async () => {
  const { renderBootLangHistory } = await import("../src/boot/langHistory.js");
  const row = withSegments(HIST(2026, { ["한".repeat(40)]: 70, ["L".repeat(60)]: 30 }), []);
  const svg = renderBootLangHistory({ rows: [row], colors: {}, legend: [], mover: { language: "한".repeat(60), delta: -5, since: 2025 }, yearCount: 1 }, { githubId: "octo" });
  assert.match(svg, /…/);
  assert.doesNotMatch(svg, /한{32}/);
  assert.doesNotMatch(svg, /L{30}/);
  assert.ok(fits760(svg));
});

// ---- cursor placement

test("consoleCard puts the cursor after the full terminal width of the last line, CJK included", () => {
  const cursorX = (text) => Number(consoleCard({ lines: [[[text]]], width: 400, title: "t", label: "l", cursor: true }).match(/class="bt-cur"[^>]* x="([\d.]+)"/)[1]);
  assert.equal(cursorX("ab"), 16 + 2 * 7.8 + 1);
  assert.equal(cursorX("한한"), 16 + 4 * 7.8 + 1);
});

// ---- neofetch, ascii, skills, contributors

const FIELDS = (extra = {}) => ({
  login: "octo", name: "Octo Cat", publicRepos: 31, followers: 1234, totalStars: 5678, contributionsYear: 2481,
  languages: ["TypeScript", "JavaScript", "Python"], partial: false, ...extra
});
const cols760 = (svg) => svg.split("\n").filter((l) => l.startsWith("<text")).every((l) => {
  const text = l.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&");
  return columnWidth(text) <= Math.floor((720 - 32) / 7.8);
});

test("boot neofetch is a login, motd and prompt with the profile fields", async (t) => {
  const { renderBootNeofetch } = await import("../src/boot/neofetch.js");
  mock.timers.enable({ apis: ["Date"], now: Date.parse("2026-11-10T12:00:00Z") });
  t.after(() => mock.timers.reset());
  const svg = renderBootNeofetch(FIELDS(), { githubId: "octo", color: true });
  const text = svg.replace(/<[^>]+>/g, "");
  for (const part of ["octo login: octo", "Password:", "Last login: Tue Nov 10 12:00:00 2026 from github.com", "Welcome to octo GNU/Linux 6.8 (GitHub)", "Name:", "Octo Cat",
    "Repositories:  31 public", "Followers:     1,234", "Stars:         5,678", "Contributions: 2,481", "Languages:     TypeScript, JavaScript, Python", "octo@github:~$"]) {
    assert.ok(text.includes(part), part);
  }
  assert.match(svg, /class="bt-cur"/);
  assert.doesNotMatch(svg, /pull request/);
});

test("boot neofetch colours languages only with color=1, and flags partial data", async () => {
  const { renderBootNeofetch } = await import("../src/boot/neofetch.js");
  const mono = renderBootNeofetch(FIELDS({ partial: true }), { githubId: "octo" });
  const colour = renderBootNeofetch(FIELDS(), { githubId: "octo", color: true });
  assert.match(mono, /some fields limited by API/);
  assert.doesNotMatch(colour, /some fields limited/);
  assert.match(colour, /<tspan fill="#5fa8ff">TypeScript/);
  assert.doesNotMatch(mono, /<tspan fill="#5fa8ff">TypeScript/);
});

test("boot neofetch handles no languages and truncates long / CJK values within the column budget", async () => {
  const { renderBootNeofetch } = await import("../src/boot/neofetch.js");
  assert.match(renderBootNeofetch(FIELDS({ languages: [] }), { githubId: "octo" }), /Languages:[^\n]*none/);
  const svg = renderBootNeofetch(FIELDS({ login: "u".repeat(60), name: "한".repeat(80), languages: ["Language".repeat(20), "Go"] }), { githubId: "u".repeat(60) });
  assert.match(svg, /…/);
  assert.doesNotMatch(svg, /한{40}/);
  assert.ok(cols760(svg));
});

const ART = (fill = null) => ["@@  ##", "  %%  ", "##  @@"].map((row) => [...row].map((ch) => ({ ch, fill: ch === " " ? null : fill })));

test("boot ascii loads an initramfs splash around the art the card computed", async () => {
  const { renderBootAscii } = await import("../src/boot/ascii.js");
  const svg = renderBootAscii(ART(), { githubId: "octo" });
  assert.match(svg, /Loading initial ramdisk for <\/tspan>|Loading initial ramdisk for octo \.\.\./);
  assert.match(svg, /fb0: 6x3 ASCII framebuffer, avatar ready/);
  assert.match(svg, /textLength="/);
});

test("boot ascii keeps cell colours with color=1 and falls back to console tones without", async () => {
  const { renderBootAscii } = await import("../src/boot/ascii.js");
  const colour = renderBootAscii(ART("#ff8800"), { githubId: "octo", color: true });
  const mono = renderBootAscii(ART("#ff8800"), { githubId: "octo" });
  assert.match(colour, /fill="#ff8800"/);
  assert.doesNotMatch(mono, /fill="#ff8800"/);
  assert.match(renderBootAscii([], { githubId: "octo" }), /fb0: 0x0 ASCII framebuffer/);
});

test("boot ascii widens the card for wide art and truncates a long user name", async () => {
  const { renderBootAscii } = await import("../src/boot/ascii.js");
  const wide = [Array.from({ length: 140 }, () => ({ ch: "@", fill: null }))];
  assert.match(renderBootAscii(wide, { githubId: "octo" }), /viewBox="0 0 (1[1-9]\d\d|[2-9]\d\d\d) /);
  assert.ok(cols760(renderBootAscii(ART(), { githubId: "한".repeat(80) })));
});

const ICON = (slug, hex, title = slug) => ({ slug, title, hex });

test("boot skills loads one kernel module per icon with a brand-colour tile", async () => {
  const { renderBootSkills } = await import("../src/boot/skills.js");
  const svg = renderBootSkills([ICON("typescript", "3178C6"), ICON("go", "00ADD8")], []);
  assert.match(svg, /modprobe -a typescript go/);
  assert.equal((svg.match(/Loaded kernel module/g) ?? []).length, 2);
  assert.match(svg, /typescript\.ko/);
  assert.match(svg, /<rect [^>]*width="13" height="13"[^>]*fill="#3178C6"/);
  assert.match(svg, /<rect [^>]*width="13" height="13"[^>]*fill="#00ADD8"/);
});

test("boot skills fails unknown icons and loads nothing when every icon is unknown", async () => {
  const { generateSkillsSvg } = await import("../src/skillIcons.js");
  const svg = await generateSkillsSvg("boot", "octo", { icons: "foo,bar" });
  assert.equal((svg.match(/>FAILED</g) ?? []).length, 2);
  assert.match(svg, /foo\.ko/);
  assert.match(svg, /bar\.ko/);
  assert.match(svg, /: not found/);
  assert.doesNotMatch(svg, /Loaded kernel module/);
});

test("boot skills keeps the order, lifts near-black tiles and truncates long names", async () => {
  const { renderBootSkills } = await import("../src/boot/skills.js");
  const svg = renderBootSkills([ICON("rust", "000000"), ICON("x".repeat(200), "ffffff")], ["한".repeat(80)]);
  assert.doesNotMatch(svg, /fill="#000000"/);
  assert.match(svg, /…/);
  assert.ok(cols760(svg));
});

const PEOPLE = [{ login: "alice", commits: 412 }, { login: "bob", commits: 1 }];
const GRID = (fill) => [[{ ch: "@", fill }, { ch: "@", fill }, { ch: "#", fill: "#00f" }], [null, { ch: "@", fill }, null]];

test("boot contributors lists users with a dominant-colour avatar and a log-scaled bar", async () => {
  const { renderBootContributors } = await import("../src/boot/contributors.js");
  const svg = renderBootContributors({ owner: "octo", name: "repo" }, PEOPLE, [GRID("#f00"), null]);
  for (const part of ["loginctl list-users --repo octo/repo", "UID", "USER", "COMMITS", "1000", "1001", "alice", "bob", "412", "2 users listed."]) {
    assert.ok(svg.includes(part), part);
  }
  assert.match(svg, /<circle [^>]*r="7"[^>]*fill="#f00"/);
  const widths = [...svg.matchAll(/<rect class="bt-in"[^>]*width="([\d.]+)" height="10"/g)].map((m) => Number(m[1]));
  assert.equal(widths.length, 2);
  assert.ok(widths[0] > widths[1] && widths[1] > 0);
  assert.match(svg, /<circle [^>]*r="7"[^>]*fill="none"/); // bob has no avatar: an empty ring
});

test("boot contributors handles nobody, one user and long / CJK names within the column budget", async () => {
  const { renderBootContributors } = await import("../src/boot/contributors.js");
  const none = renderBootContributors({ owner: "o", name: "r" }, [], []);
  assert.match(none, /No contributors found/);
  assert.match(none, /0 users listed\./);
  assert.match(renderBootContributors({ owner: "o", name: "r" }, [PEOPLE[0]], [null]), /1 user listed\./);
  const svg = renderBootContributors({ owner: "o".repeat(40), name: "r".repeat(60) }, [{ login: "한".repeat(40), commits: 1e9 }], [null]);
  assert.match(svg, /…/);
  assert.ok(cols760(svg));
});

const DASH_COLS = Math.floor((760 - 2 * 16) / 7.8);
const dashFits = (svg) => textLines(svg).every((l) => fitCols(l, DASH_COLS) === l);
const dashModel = (over = {}) => ({
  login: "octo", publicRepos: 31, stars: 1204, prs: 77, issues: 5, contributionsYear: 2481,
  contributions: { "2026-12-13": 5, "2026-12-10": 2, "2026-06-20": 40 },
  streak: { current: 23, longest: 90 },
  languages: [{ name: "TypeScript", pct: 41 }, { name: "JavaScript", pct: 33 }, { name: "Python", pct: 11 }, { name: "Go", pct: 9 }, { name: "Other", pct: 6 }],
  ...over
});

test("boot dashboard is a full boot log ending on the login prompt with a cursor", async () => {
  const { renderBootDashboard } = await import("../src/boot/dashboard.js");
  const svg = renderBootDashboard(dashModel(), { githubId: "octo", languageColors: { TypeScript: "#3178c6" } });
  const text = textLines(svg).join("\n");
  for (const part of ["Linux version 6.8.0-octo (root@github) #2481 SMP", "user=octo theme=boot", "CPU0: TypeScript 41%  JavaScript 33%  Python 11%", "Memory: 31 repos, 1,204 stars, 77 PRs available", "contrib: ", "2,481 in 365 days", "Reached target streak.target - 23-day contribution streak.", "octo GNU/Linux 6.8 tty1", "octo login: "]) {
    assert.ok(text.includes(part), part);
  }
  assert.doesNotMatch(svg, /Go<\/tspan>/);
  assert.match(svg, /fill="#3178c6"/);
  assert.equal(svg.match(/<rect class="bt-in"[^>]*width="5"/g).length, 26);
  assert.match(svg, / login: <\/tspan><\/text>\s*<rect class="bt-cur"/);
  assert.doesNotMatch(svg, /git-log|pr-issue/);
});

test("boot dashboard handles missing data", async () => {
  const { renderBootDashboard } = await import("../src/boot/dashboard.js");
  const svg = renderBootDashboard(dashModel({ publicRepos: null, stars: null, prs: null, languages: [], contributions: {}, contributionsYear: 0, streak: { current: 0, longest: 0 } }), { githubId: "octo" });
  assert.match(svg, /no language data/);
  assert.match(svg, /n\/a/);
  assert.match(svg, /no active contribution streak/);
  assert.match(svg, / login: <\/tspan><\/text>\s*<rect class="bt-cur"/);
});

test("boot dashboard truncates long and CJK names within the column budget", async () => {
  const { renderBootDashboard } = await import("../src/boot/dashboard.js");
  for (const login of ["u".repeat(120), "한".repeat(60)]) {
    const svg = renderBootDashboard(dashModel({ login, languages: [{ name: "한".repeat(60), pct: 50 }, { name: "L".repeat(80), pct: 50 }] }), { githubId: "u" });
    assert.match(svg, /…/);
    assert.ok(dashFits(svg), login.slice(0, 2));
  }
});

test("boot error card wraps a long message instead of cutting it", () => {
  const message = "GitHub API rate limit exceeded. Set GITHUB_TOKEN or GH_TOKEN to raise the limit. Resets at 12:00 UTC.";
  const svg = generateErrorSvg("boot", { user: "u", type: "stats", message });
  const text = svg.replace(/<[^>]+>/g, "");
  assert.match(text, /raise the limit/);
  assert.match(text, /Resets at 12:00 UTC/);
});

test("boot error card keeps a long login and type inside the column budget", () => {
  const svg = generateErrorSvg("boot", { user: "u".repeat(39), type: "lang-history-extra-long-type", message: "Unknown theme: foo. Use one of: mac, powershell, ubuntu, win98, winxp, editor, boot" });
  const message = svg.replace(/<[^>]+>/g, "").replace(/\n\[ *\d+\.\d+\] /g, " ");
  assert.match(message, /Use one of: mac, powershell, ubuntu, win98, winxp, editor, boot/);
  assertFits("error", svg);
});

const unesc = (s) => s.replace(/<[^>]+>/g, "").replaceAll("&lt;", "<").replaceAll("&gt;", ">").replaceAll("&quot;", '"').replaceAll("&#39;", "'").replaceAll("&amp;", "&");
function assertFits(name, svg) {
  const width = Number(svg.match(/viewBox="0 0 (\d+)/)[1]);
  const budget = Math.floor((width - 2 * 16) / 7.8);
  for (const t of svg.matchAll(/<text x="([\d.]+)"([^>]*)>([\s\S]*?)<\/text>/g)) {
    if (t[2].includes("textLength") || t[2].includes("text-anchor")) continue;
    const text = unesc(t[3]);
    const used = (Number(t[1]) - 16) / 7.8 + columnWidth(text);
    assert.ok(used <= budget + 0.01, `${name}: ${used.toFixed(1)} > ${budget} cols: ${text.slice(0, 80)}`);
  }
}

test("every boot card fits its column budget with a 39-char login and long CJK text", async () => {
  const m = (f) => import(`../src/boot/${f}.js`);
  const evil = `<b>&"'</b> 한국어커밋메시지가아주길어서잘려야합니다 😀😀😀 ${"x".repeat(120)}`;
  const longRepo = "r".repeat(70);
  const login = "u".repeat(39);
  const now = new Date().toISOString();
  const cases = {
    error: (await m("errorCard")).renderBootError({ user: login, type: "graph", message: evil }),
    gitlog: (await m("gitLog")).renderBootGitLog([{ sha: "abcdef1234", message: evil, repoName: longRepo, repoFullName: `o/${longRepo}`, ownerLogin: "other", date: "2020-01-01T00:00:00Z" }], { githubId: login, lines: 8 }),
    prissue: (await m("prIssue")).renderBootPrIssue([{ kind: "PR", number: 123456, state: "merged", title: evil, repoName: longRepo, repoFullName: `x/${longRepo}`, ownerLogin: "x" }], { githubId: login }),
    htop: (await m("htop")).renderBootHtop({ login, rows: [{ name: longRepo, res: 123456789, description: evil, pushedAt: Date.now() }], load: [1234.5, 2, 3], uptimeMs: 1e12 }, { githubId: login }),
    repo: (await m("repo")).renderBootRepo({ fullName: `${"o".repeat(39)}/${longRepo}`, name: longRepo, description: evil, language: "Jupyter Notebook Extra Long", license: "Apache-2.0-with-LLVM-exception", branch: "feature/very-long-branch-name", release: "v1.2.3-alpha.very.long.tag.name (3 days ago)", stars: 1234567, forks: 123456, watchers: 99999, openIssues: 12345, topics: [evil, "a"], activity: Array(52).fill(3), pushedAt: now, pushed: "now", createdAt: now, created: "now", isPrivate: true }),
    stats: (await m("stats")).renderBootStats({ login, name: evil, totalStars: 1e9, partial: true }, {}),
    streak: (await m("streak")).renderBootStreak({ contributions: {}, streak: { currentStreak: 3, currentRange: { start: "2026-12-10", end: "2026-12-14" } } }, { githubId: login }),
    toplang: (await m("topLang")).renderBootTopLang({ login, rows: [{ language: "한국어언어이름이길다", pct: 100, color: "#fff" }] }, { repoCount: 3 }),
    neofetch: (await m("neofetch")).renderBootNeofetch({ login, name: evil, languages: [evil, "Go", "Rust"], partial: true }, { color: true }),
    skills: (await m("skills")).renderBootSkills([], [evil, "foo"], {}),
    contributors: (await m("contributors")).renderBootContributors({ owner: "o".repeat(39), name: longRepo }, [{ login: evil, commits: 123456789 }], [[]], {}),
    langhistory: (await m("langHistory")).renderBootLangHistory({ rows: [{ year: 2020, total: 0, byLanguage: {} }, { year: 2021, total: 10, byLanguage: { [evil]: 7, Other: 3 }, segments: [[evil, 7], ["Other", 3]] }], colors: {}, mover: { language: evil, delta: 12.4, since: 2020 } }, { githubId: login }),
    dashboard: (await m("dashboard")).renderBootDashboard({ login, languages: [{ name: evil, pct: 33.3 }, { name: "Other", pct: 1 }], contributions: {}, contributionsYear: 1234567 }, {}),
    ascii: (await m("ascii")).renderBootAscii([[{ ch: "<", fill: "#fff" }, { ch: " " }, { ch: "&" }]], { githubId: login }),
    graph: (await m("graph")).renderBootGraph({ contributions: {}, total: 0, firstSunday: new Date("2025-12-14T00:00:00"), today: new Date() }, { githubId: login })
  };
  assert.equal(Object.keys(cases).length, 15);
  for (const [name, svg] of Object.entries(cases)) assertFits(name, svg);
});
