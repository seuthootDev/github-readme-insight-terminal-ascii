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
