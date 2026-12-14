import "./helpers/env.js";
import assert from "node:assert/strict";
import { test } from "node:test";

import { isBoot } from "../src/themes.js";
import { generateErrorSvg } from "../src/errorCard.js";
import { freezeAnimation } from "../src/renderer.js";
import { STATIC_CSS, consoleCard, fitCols } from "../src/boot/kit.js";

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

test("boot error card truncates a long message by terminal columns", () => {
  const svg = generateErrorSvg("boot", { user: "u", type: "stats", message: "한".repeat(200) });
  assert.match(svg, /…/);
  const panic = svg.split("\n").find((l) => l.startsWith("<text") && l.includes("Kernel panic - not syncing: <"));
  assert.match(panic, /한+…<\/tspan>/);
  assert.doesNotMatch(panic, /한{100}/);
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
