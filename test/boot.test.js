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
