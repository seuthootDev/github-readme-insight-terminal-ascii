import assert from "node:assert/strict";
import { test } from "node:test";
import { Jimp } from "jimp";

import { matchSnapshot } from "./helpers/snapshot.js";
import { avatarLayout, generateContributorsSvg, resolveContributorsRepo } from "../src/contributors.js";

async function pngBytes(color) {
  const image = new Jimp({ width: 40, height: 40, color });
  // A lighter square in the middle so the avatar has some contrast.
  for (let y = 12; y < 28; y += 1) for (let x = 12; x < 28; x += 1) image.setPixelColor(0xffffffff, x, y);
  return image.getBuffer("image/png");
}

function mockGithub(t, contributors, { failAvatarFor = null } = {}) {
  return t.mock.method(globalThis, "fetch", async (url) => {
    const href = String(url);
    if (href.includes("/contributors")) return Response.json(contributors);
    if (failAvatarFor && href.includes(failAvatarFor)) return new Response(null, { status: 404 });
    return new Response(await pngBytes(0x3366ccff), { headers: { "content-type": "image/png" } });
  });
}

test("repo accepts owner/name, a URL, or user + name", () => {
  assert.deepEqual(resolveContributorsRepo("", "octo/repo"), { owner: "octo", name: "repo" });
  assert.deepEqual(resolveContributorsRepo("", "https://github.com/octo/repo/"), { owner: "octo", name: "repo" });
  assert.deepEqual(resolveContributorsRepo("octo", "repo"), { owner: "octo", name: "repo" });
  assert.throws(() => resolveContributorsRepo("", ""), /repo/);
  assert.throws(() => resolveContributorsRepo("", "repo"), /owner\/name/);
});

test("avatars shrink as the list grows", () => {
  const sizes = [1, 6, 7, 12, 13, 24, 25, 30].map((n) => avatarLayout(n).diameter);
  assert.deepEqual(sizes, [76, 76, 60, 60, 46, 46, 38, 38]);
});

test("draws one round ASCII avatar per human contributor, bots left out", async (t) => {
  const fetch = mockGithub(t, [
    { login: "alice", type: "User", contributions: 42, avatar_url: "https://avatars.example/u/1?v=4" },
    { login: "dependabot[bot]", type: "Bot", contributions: 9, avatar_url: "https://avatars.example/u/2?v=4" },
    { login: "bob", type: "User", contributions: 1, avatar_url: "https://avatars.example/u/3?v=4" }
  ]);
  const svg = await generateContributorsSvg("mac", "", { repo: "octo/repo" });

  assert.match(fetch.mock.calls[0].arguments[0], /\/repos\/octo\/repo\/contributors\?per_page=100$/);
  assert.match(svg, /^<svg/);
  assert.match(svg, /<title>Contributors of octo\/repo<\/title>/);
  assert.match(svg, />alice</);
  assert.match(svg, />bob</);
  assert.doesNotMatch(svg, /dependabot/);
  assert.equal((svg.match(/class="line-who"/g) ?? []).length, 2);
  assert.match(svg, /style="clip-path:url\(#avatar-clip-76\)"/);
  assert.match(svg, /textLength="76"/);
  assert.match(svg, /prefers-reduced-motion/);
});

test("a missing avatar falls back to the initial instead of failing the card", async (t) => {
  mockGithub(t, [{ login: "carol", type: "User", contributions: 3, avatar_url: "https://avatars.example/u/9?v=4" }], { failAvatarFor: "/u/9" });
  const svg = await generateContributorsSvg("mac", "", { repo: "octo/repo" });
  assert.match(svg, />C</);
  assert.match(svg, />carol</);
});

test("unknown repositories report a clear error", async (t) => {
  t.mock.method(globalThis, "fetch", async () => new Response(null, { status: 404 }));
  await assert.rejects(generateContributorsSvg("mac", "", { repo: "octo/nope" }), /repository not found/);
});

test("scale changes the output dimensions but preserves the natural viewBox", async (t) => {
  mockGithub(t, []);
  const card = (scale) => generateContributorsSvg("mac", "", { repo: "octo/repo", scale });
  const dimensions = /<svg [^>]*width="(\d+)" height="(\d+)" viewBox="([^"]+)"/;
  const [, width, height, viewBox] = (await card()).match(dimensions);
  for (const [input, factor] of [[0.5, 0.5], [0, 0.05], [10, 3], ["abc", 1]]) {
    const [, w, h, view] = (await card(input)).match(dimensions);
    assert.equal(Number(w), Math.round(Number(width) * factor));
    assert.equal(Number(h), Math.round(Number(height) * factor));
    assert.equal(view, viewBox);
  }
});

test("renders the boot theme as a loginctl user list, other themes untouched", async (t) => {
  mockGithub(t, [
    { login: "alice", type: "User", contributions: 412, avatar_url: "https://avatars.example/u/1?v=4" },
    { login: "dependabot[bot]", type: "Bot", contributions: 9, avatar_url: "https://avatars.example/u/2?v=4" },
    { login: "bob", type: "User", contributions: 6, avatar_url: "https://avatars.example/u/3?v=4" },
    { login: "carol", type: "User", contributions: 1, avatar_url: "https://avatars.example/u/9?v=4" }
  ], { failAvatarFor: "/u/9" });
  const boot = await generateContributorsSvg("boot", "", { repo: "octo/repo" });
  matchSnapshot("contributors-boot", boot);
  assert.match(boot, /loginctl list-users --repo octo\/repo/);
  assert.match(boot, /3 users listed\./);
  assert.doesNotMatch(boot, /dependabot/);
  assert.equal(await generateContributorsSvg("mac", "", { repo: "octo/repo" }), await generateContributorsSvg("ubuntu", "", { repo: "octo/repo" }));
});
