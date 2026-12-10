// HTTP-level checks for routes that don't need GitHub (skills card, validation, redirects).
import assert from "node:assert/strict";
import { after, before, test } from "node:test";

process.env.VERCEL = "1"; // import the app without auto-listening on PORT
process.env.CACHE_TTL_SECONDS = "1800"; // keep header assertions deterministic
const { default: app } = await import("../src/server.js");

let server;
let base;

before(async () => {
  server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});

after(() => new Promise((resolve) => server.close(resolve)));

test("bare root serves the URL builder page", async () => {
  const res = await fetch(`${base}/`);
  assert.equal(res.status, 200);
  assert.match(res.headers.get("content-type"), /text\/html/);
  const html = await res.text();
  assert.match(html, /<title>Terminal-Style GitHub README Stats Cards \| Card Builder<\/title>/);
  assert.match(html, /<meta property="og:image" content="https:\/\/[^"]+\.png">/);
  assert.match(html, /name="exclude"/);
  // Every card type the server knows must be selectable in the builder.
  const { getAvailableRenderTypes } = await import("../src/renderer.js");
  for (const type of getAvailableRenderTypes()) {
    assert.match(html, new RegExp(`<option value="${type}">`), `builder is missing ${type}`);
  }
});

test("robots.txt and sitemap.xml point crawlers at the builder", async () => {
  const robots = await fetch(`${base}/robots.txt`, { headers: { "x-forwarded-proto": "https" } });
  assert.equal(robots.status, 200);
  assert.match(robots.headers.get("content-type"), /text\/plain/);
  assert.match(await robots.text(), /^Sitemap: https:\/\/127\.0\.0\.1:\d+\/sitemap\.xml$/m);

  const sitemap = await fetch(`${base}/sitemap.xml`);
  assert.equal(sitemap.status, 200);
  assert.match(sitemap.headers.get("content-type"), /xml/);
  assert.match(await sitemap.text(), /<loc>http:\/\/127\.0\.0\.1:\d+\/<\/loc>/);
});

test("root with a user still renders the graph card", async () => {
  const res = await fetch(`${base}/?theme=nope&user=x`);
  assert.match(res.headers.get("content-type"), /image\/svg\+xml/);
});

test("skills card is cached and sent with CDN cache headers", async () => {
  const first = await fetch(`${base}/svg/skills?i=js,ts`);
  assert.equal(first.status, 200);
  assert.match(first.headers.get("content-type"), /image\/svg\+xml/);
  assert.match(first.headers.get("cache-control"), /s-maxage=\d+/);
  assert.equal(first.headers.get("x-cache"), "MISS");
  const body = await first.text();
  assert.match(body, /^<svg/);

  const second = await fetch(`${base}/svg/skills?i=js,ts`);
  assert.equal(second.headers.get("x-cache"), "HIT");
  assert.equal(await second.text(), body);
});

test("cache_seconds extends CDN caching, clamped to one day", async () => {
  const extended = await fetch(`${base}/svg/skills?i=js&cache_seconds=7200`);
  assert.equal(extended.status, 200);
  assert.match(extended.headers.get("cache-control"), /s-maxage=7200/);

  const maxed = await fetch(`${base}/svg/skills?i=ts&cache_seconds=999999`);
  assert.match(maxed.headers.get("cache-control"), /s-maxage=86400/);
});

test("cache_seconds below the default or invalid is ignored", async () => {
  const tooShort = await fetch(`${base}/svg/skills?i=react&cache_seconds=5`);
  assert.match(tooShort.headers.get("cache-control"), /s-maxage=1800/);

  const invalid = await fetch(`${base}/svg/skills?i=nodejs&cache_seconds=abc`);
  assert.match(invalid.headers.get("cache-control"), /s-maxage=1800/);
});

test("missing user returns a briefly cached error card", async () => {
  const res = await fetch(`${base}/svg/stats`);
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("cache-control"), "public, max-age=300, s-maxage=300");
  assert.match(await res.text(), /user/i);
});

test("unknown type and theme return error cards", async () => {
  const badType = await (await fetch(`${base}/svg/nope?user=x`)).text();
  assert.match(badType, /Unknown render type/);
  const badTheme = await (await fetch(`${base}/svg/skills?i=js&theme=nope`)).text();
  assert.match(badTheme, /Unknown theme/);
});

test("user= accepts @handle and GitHub profile URLs", async () => {
  for (const user of ["@torvalds", "https://github.com/torvalds", "github.com/torvalds/"]) {
    const svg = await (await fetch(`${base}/svg/nope?user=${encodeURIComponent(user)}`)).text();
    assert.match(svg, /[^@]torvalds@MacBook/, user);
    assert.doesNotMatch(svg, /github\.com/, user);
  }
});

test("theme ignores case", async () => {
  const mac = await (await fetch(`${base}/svg/skills?i=js&theme=mac`)).text();
  const mixed = await (await fetch(`${base}/svg/skills?i=js&theme=Mac`)).text();
  assert.doesNotMatch(mixed, /Unknown theme/);
  assert.equal(mixed, mac);
  const upper = await (await fetch(`${base}/svg/skills?i=js&theme=WIN98`)).text();
  assert.doesNotMatch(upper, /Unknown theme/);
  assert.equal(upper, await (await fetch(`${base}/svg/skills?i=js&theme=win98`)).text());
});

test("editor theme takes its colour scheme from the link", async () => {
  const card = async (query) => (await fetch(`${base}/svg/skills?i=js&theme=editor${query}`)).text();
  const dark = await card("");
  const light = await card("&scheme=light");
  assert.match(dark, /rx="8" fill="#1f1f1f"/);
  assert.match(light, /rx="8" fill="#ffffff"/);
  assert.equal(await card("&scheme=dark"), dark);
  assert.equal(await card("&scheme=nope"), dark);
});

test("editor theme switches to IntelliJ with ide=intellij", async () => {
  const card = async (query) => (await fetch(`${base}/svg/skills?i=js&theme=editor${query}`)).text();
  const vscode = await card("");
  const intellij = await card("&ide=intellij");
  assert.match(intellij, /rx="10" fill="#2b2d30"/);
  assert.doesNotMatch(vscode, /font-family="Inter/);
  assert.match(intellij, /font-family="Inter/);
  assert.equal(await card("&ide=vscode"), vscode);
  assert.equal(await card("&ide=nope"), vscode);
});

test("animate=0 serves the final frame, cached apart from the animated card", async () => {
  const { STATIC_CSS } = await import("../src/win98/kit.js");
  const card = async (query) => (await fetch(`${base}/svg/skills?i=js&theme=win98${query}`)).text();
  const animated = await card("");
  const still = await card("&animate=0");
  assert.ok(!animated.includes(`${STATIC_CSS}</style>`));
  assert.ok(still.includes(`${STATIC_CSS}</style>`));
  assert.equal(await card("&animate=off"), still);
  assert.equal(await card("&animate=1"), animated);
});

test("builder offers a dark/light <picture> snippet for the editor theme", async () => {
  const html = await (await fetch(`${base}/`)).text();
  // Starts hidden; render() shows it only for the editor theme.
  assert.match(html, /<div class="snippet" data-picture hidden>[\s\S]*?data-copy="picture"[\s\S]*?<pre id="picture"><\/pre>/);
  assert.match(html, /out\.picture\.textContent = editor \? pictureSnippet\(/);

  const source = html.match(/function pictureSnippet\([\s\S]*?\n {2}\}\r?\n/)?.[0];
  assert.ok(source, "pictureSnippet() not found in the builder page");
  const pictureSnippet = new Function(`${source}; return pictureSnippet;`)();
  const url = "https://example.com/svg/stats?user=YOUR_GITHUB_USERNAME&theme=editor&scheme=light&ide=intellij";
  const snippet = pictureSnippet("https://example.com/", "GitHub stats", url);
  const dark = "https://example.com/svg/stats?user=YOUR_GITHUB_USERNAME&amp;theme=editor&amp;scheme=dark&amp;ide=intellij";
  const light = "https://example.com/svg/stats?user=YOUR_GITHUB_USERNAME&amp;theme=editor&amp;scheme=light&amp;ide=intellij";
  assert.equal(snippet, [
    '<a href="https://example.com/">',
    "  <picture>",
    `    <source media="(prefers-color-scheme: dark)" srcset="${dark}" />`,
    `    <source media="(prefers-color-scheme: light)" srcset="${light}" />`,
    `    <img alt="GitHub stats" src="${dark}" />`,
    "  </picture>",
    "</a>"
  ].join("\n"));
  // Every & is escaped, so the copied text is valid HTML.
  assert.doesNotMatch(snippet, /&(?!amp;)/);
});

test("htop route renders the card with lines= and exclude=, and errors for unknown users", async (t) => {
  const realFetch = globalThis.fetch;
  const repos = ["alpha", "beta", "gamma", "delta"].map((name, i) => ({
    name, full_name: `octo/${name}`, owner: { login: "octo" }, fork: false, archived: false, language: "Go",
    stargazers_count: i, forks_count: 0, size: 10, created_at: "2024-01-01T00:00:00Z", pushed_at: "2024-02-01T00:00:00Z"
  }));
  // Only GitHub is faked; requests to the local server still go through.
  t.mock.method(globalThis, "fetch", async (input, init) => {
    const href = String(input);
    if (!href.startsWith("https://api.github.com/")) return realFetch(input, init);
    if (href.endsWith("/users/octo")) return Response.json({ login: "octo", created_at: "2020-01-01T00:00:00Z" });
    if (href.includes("/users/octo/repos")) return Response.json(repos);
    if (href.includes("/users/octo/events/public")) return Response.json([]);
    return new Response("{}", { status: 404 });
  });

  const res = await fetch(`${base}/svg/htop?user=octo&lines=3&exclude=beta&theme=win98&scale=0.5`);
  assert.equal(res.status, 200);
  assert.match(res.headers.get("content-type"), /image\/svg\+xml/);
  assert.match(res.headers.get("cache-control"), /s-maxage=1800/);
  const svg = await res.text();
  assert.match(svg, /<title>MS-DOS Prompt - HTOP<\/title>/);
  assert.match(svg, /width="[\d.]+" height="[\d.]+" viewBox="0 0 (\d+) /);
  for (const name of ["alpha", "gamma", "delta"]) assert.match(svg, new RegExp(`>${name}</tspan>`));
  assert.doesNotMatch(svg, />beta</);

  const missing = await fetch(`${base}/svg/htop?user=nobody`);
  assert.equal(missing.headers.get("cache-control"), "public, max-age=300, s-maxage=300");
  assert.match(await missing.text(), /user not found/);
});
