// Snapshot tests for every card type, rendered from recorded GitHub responses at a frozen time.
import "./helpers/env.js";
import assert from "node:assert/strict";
import { after, mock, test } from "node:test";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { generateSvg } from "../src/renderer.js";
import { renderOptionsFromQuery } from "../src/cardOptions.js";
import { generateErrorSvg } from "../src/errorCard.js";
import { installFetchFixtures } from "./helpers/fetchFixtures.js";
import { matchSnapshot } from "./helpers/snapshot.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const USER = "seuthootDev";
const REPO = "seuthootDev/github-readme-insight-terminal-ascii";

if (process.env.RECORD_FIXTURES === "1") {
  // Recording needs a token (lang-history uses GraphQL); pick it up from .env like the server does.
  try {
    for (const line of readFileSync(join(ROOT, ".env"), "utf8").split("\n")) {
      const match = line.trim().match(/^([A-Z_]+)=(.*)$/);
      if (match && !(match[1] in process.env)) process.env[match[1]] = match[2].replace(/^["']|["']$/g, "");
    }
  } catch {
  }
} else {
  // Replay never touches the network, but a token must be set so the same code paths run as when recording.
  delete process.env.GH_TOKEN;
  process.env.GITHUB_TOKEN = "test-token";
}

const fixtures = installFetchFixtures(join(ROOT, "test", "fixtures", "github.json"));
mock.timers.enable({ apis: ["Date"], now: Date.parse(fixtures.recordedAt) });

after(() => {
  fixtures.save();
  fixtures.restore();
  mock.timers.reset();
});

const CASES = [
  ["graph-mac", { type: "graph", themeName: "mac" }],
  ["graph-windows", { type: "graph", themeName: "windows" }],
  ["graph-ubuntu", { type: "graph", themeName: "ubuntu" }],
  ["stats-mac", { type: "stats", themeName: "mac" }],
  ["stats-mac-static", { type: "stats", themeName: "mac", animate: false }],
  ["stats-windows", { type: "stats", themeName: "windows" }],
  ["top-lang-mac", { type: "top-lang", themeName: "mac" }],
  ["top-lang-mac-exclude", { type: "top-lang", themeName: "mac", exclude: "gravita" }],
  ["streak-ubuntu", { type: "streak", themeName: "ubuntu" }],
  ["git-log-mac", { type: "git-log", themeName: "mac" }],
  ["git-log-mac-exclude", { type: "git-log", themeName: "mac", exclude: "awesome-ascii" }],
  ["pr-issue-mac", { type: "pr-issue", themeName: "mac" }],
  ["repo-mac", { type: "repo", themeName: "mac", repo: REPO }],
  ["lang-history-mac", { type: "lang-history", themeName: "mac" }],
  ["htop-mac", { type: "htop", themeName: "mac" }],
  ["htop-mac-exclude", { type: "htop", themeName: "mac", exclude: "github-readme-insight-terminal-ascii", lines: 5 }],
  ["htop-windows", { type: "htop", themeName: "windows" }],
  ["htop-ubuntu", { type: "htop", themeName: "ubuntu" }],
  ["dashboard-mac", { type: "dashboard", themeName: "mac" }],
  ["dashboard-mac-exclude", { type: "dashboard", themeName: "mac", exclude: "dash_vtk_and_vtk.js,qml-vtk-python-pyside6,RAG_test" }],
  ["neofetch-mac-color", { type: "neofetch", themeName: "mac", color: true }],
  ["neofetch-mac-exclude", { type: "neofetch", themeName: "mac", exclude: "dash_vtk_and_vtk.js,qml-vtk-python-pyside6,RAG_test" }],
  ["ascii-mac-mono", { type: "ascii", themeName: "mac" }],
  ["skills-mac", { type: "skills", themeName: "mac", icons: "js,ts,react,nodejs,docker,postgres,unknown-icon-xyz" }],
  ["stats-boot", { type: "stats", themeName: "boot" }],
  ["dashboard-boot", { type: "dashboard", themeName: "boot" }],
  ["dashboard-boot-exclude", { type: "dashboard", themeName: "boot", exclude: "dash_vtk_and_vtk.js,qml-vtk-python-pyside6,RAG_test" }],
  ["top-lang-boot", { type: "top-lang", themeName: "boot" }],
  ["streak-boot", { type: "streak", themeName: "boot" }],
  ["graph-boot", { type: "graph", themeName: "boot" }],
  ["repo-boot", { type: "repo", themeName: "boot", repo: REPO }],
  ["git-log-boot", { type: "git-log", themeName: "boot" }],
  ["pr-issue-boot", { type: "pr-issue", themeName: "boot" }],
  ["htop-boot", { type: "htop", themeName: "boot" }],
  ["htop-boot-exclude", { type: "htop", themeName: "boot", exclude: "github-readme-insight-terminal-ascii", lines: 5 }],
  ["lang-history-boot", { type: "lang-history", themeName: "boot" }],
  ["neofetch-boot", { type: "neofetch", themeName: "boot", color: true }],
  ["ascii-boot", { type: "ascii", themeName: "boot", color: true }],
  ["skills-boot", { type: "skills", themeName: "boot", icons: "js,ts,react,nodejs,docker,postgres,unknown-icon-xyz" }],
  ["stats-win98", { type: "stats", themeName: "win98" }],
  ["graph-win98", { type: "graph", themeName: "win98" }],
  ["top-lang-win98", { type: "top-lang", themeName: "win98" }],
  ["streak-win98", { type: "streak", themeName: "win98" }],
  ["git-log-win98", { type: "git-log", themeName: "win98" }],
  ["pr-issue-win98", { type: "pr-issue", themeName: "win98" }],
  ["repo-win98", { type: "repo", themeName: "win98", repo: REPO }],
  ["lang-history-win98", { type: "lang-history", themeName: "win98" }],
  ["htop-win98", { type: "htop", themeName: "win98" }],
  ["dashboard-win98", { type: "dashboard", themeName: "win98" }],
  ["neofetch-win98", { type: "neofetch", themeName: "win98", color: true }],
  ["ascii-win98", { type: "ascii", themeName: "win98" }],
  ["skills-win98", { type: "skills", themeName: "win98", icons: "js,ts,react,nodejs,docker,postgres,unknown-icon-xyz" }],
  ["stats-winxp", { type: "stats", themeName: "winxp" }],
  ["graph-winxp", { type: "graph", themeName: "winxp" }],
  ["top-lang-winxp", { type: "top-lang", themeName: "winxp" }],
  ["streak-winxp", { type: "streak", themeName: "winxp" }],
  ["git-log-winxp", { type: "git-log", themeName: "winxp" }],
  ["pr-issue-winxp", { type: "pr-issue", themeName: "winxp" }],
  ["repo-winxp", { type: "repo", themeName: "winxp", repo: REPO }],
  ["lang-history-winxp", { type: "lang-history", themeName: "winxp" }],
  ["htop-winxp", { type: "htop", themeName: "winxp" }],
  ["dashboard-winxp", { type: "dashboard", themeName: "winxp" }],
  ["neofetch-winxp", { type: "neofetch", themeName: "winxp", color: true }],
  ["ascii-winxp", { type: "ascii", themeName: "winxp" }],
  ["skills-winxp", { type: "skills", themeName: "winxp", icons: "js,ts,react,nodejs,docker,postgres,unknown-icon-xyz" }],
  // Editor theme: every card in both colour schemes, as VS Code (default) and as IntelliJ.
  ...[["dark", undefined, ""], ["light", undefined, ""], ["dark", "intellij", "-intellij"], ["light", "intellij", "-intellij"]].flatMap(([scheme, ide, tag]) => [
    [`stats-editor${tag}-${scheme}`, { type: "stats", themeName: "editor", scheme, ide }],
    [`graph-editor${tag}-${scheme}`, { type: "graph", themeName: "editor", scheme, ide }],
    [`top-lang-editor${tag}-${scheme}`, { type: "top-lang", themeName: "editor", scheme, ide }],
    [`streak-editor${tag}-${scheme}`, { type: "streak", themeName: "editor", scheme, ide }],
    [`git-log-editor${tag}-${scheme}`, { type: "git-log", themeName: "editor", scheme, ide }],
    [`pr-issue-editor${tag}-${scheme}`, { type: "pr-issue", themeName: "editor", scheme, ide }],
    [`repo-editor${tag}-${scheme}`, { type: "repo", themeName: "editor", repo: REPO, scheme, ide }],
    [`lang-history-editor${tag}-${scheme}`, { type: "lang-history", themeName: "editor", scheme, ide }],
    [`htop-editor${tag}-${scheme}`, { type: "htop", themeName: "editor", scheme, ide }],
    [`dashboard-editor${tag}-${scheme}`, { type: "dashboard", themeName: "editor", scheme, ide }],
    [`neofetch-editor${tag}-${scheme}`, { type: "neofetch", themeName: "editor", color: true, scheme, ide }],
    [`ascii-editor${tag}-${scheme}`, { type: "ascii", themeName: "editor", scheme, ide }],
    [`skills-editor${tag}-${scheme}`, { type: "skills", themeName: "editor", icons: "js,ts,react,nodejs,docker,postgres,unknown-icon-xyz", scheme, ide }]
  ])
];

for (const [name, options] of CASES) {
  test(`renders ${name}`, async () => {
    const svg = await generateSvg({ githubId: USER, ...options });
    matchSnapshot(name, svg);
  });
}

// #53: a repo= URL pasted from the browser renders exactly like repo=owner/name, owner in the prompt included.
test("repo card from a pasted github.com URL matches the owner/name render", async () => {
  const expected = await generateSvg(renderOptionsFromQuery({ repo: REPO }, "repo"));
  assert.match(expected, new RegExp(`${USER}@`));
  for (const repo of [
    `https://github.com/${REPO}`,
    `github.com/${REPO}`,
    `https://github.com/${REPO}.git`,
    `https://github.com/${REPO}/tree/main`
  ]) {
    const svg = await generateSvg(renderOptionsFromQuery({ repo }, "repo"));
    assert.equal(svg, expected, repo);
  }
});

test("renders error card", () => {
  const svg = generateErrorSvg("windows", { user: USER, type: "stats", message: "GitHub API rate limit exceeded." });
  matchSnapshot("error-windows", svg);
});

test("renders win98 error card", () => {
  const svg = generateErrorSvg("win98", { user: USER, type: "stats", message: "GitHub API rate limit exceeded." });
  matchSnapshot("error-win98", svg);
});

test("renders boot error card", () => {
  const svg = generateErrorSvg("boot", { user: USER, type: "stats", message: "GitHub API rate limit exceeded. Set GITHUB_TOKEN or GH_TOKEN to raise the limit; it resets at 12:00 UTC." });
  matchSnapshot("error-boot", svg);
});

test("renders winxp error card", () => {
  const svg = generateErrorSvg("winxp", { user: USER, type: "stats", message: "GitHub API rate limit exceeded." });
  matchSnapshot("error-winxp", svg);
});

test("renders editor error card in both schemes and both IDEs", () => {
  for (const [ide, tag] of [[undefined, ""], ["intellij", "-intellij"]]) {
    for (const scheme of ["dark", "light"]) {
      const svg = generateErrorSvg("editor", { user: USER, type: "stats", message: "GitHub API rate limit exceeded.", scheme, ide });
      matchSnapshot(`error-editor${tag}-${scheme}`, svg);
    }
  }
});

// animate=0: every card family gets the rules of its own reduced-motion block, for every reader.
test("animate=0 freezes every card on its final frame", async () => {
  const { STATIC_CSS } = await import("../src/constants.js");
  const { STATIC_CSS: WIN98_STATIC_CSS } = await import("../src/win98/kit.js");
  const { STATIC_CSS: EDITOR_STATIC_CSS } = await import("../src/editor/kit.js");
  const { STATIC_CSS: BOOT_STATIC_CSS } = await import("../src/boot/kit.js");
  const expected = (theme) => (theme === "boot" ? BOOT_STATIC_CSS : theme === "win98" || theme === "winxp" ? WIN98_STATIC_CSS : theme === "editor" ? EDITOR_STATIC_CSS : STATIC_CSS);
  for (const [name, options] of CASES) {
    if (options.animate === false) continue;
    const animated = await generateSvg({ githubId: USER, ...options });
    const still = await generateSvg({ githubId: USER, ...options, animate: false });
    const at = animated.indexOf("</style>");
    assert.ok(at !== -1, name);
    assert.equal(still, animated.slice(0, at) + expected(options.themeName) + animated.slice(at), name);
  }
});
