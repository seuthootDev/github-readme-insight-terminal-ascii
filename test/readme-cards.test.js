import test from "node:test";
import assert from "node:assert/strict";

import { cardFileName, localizeReadme, requestFromUrl } from "../scripts/render-readme-cards.mjs";

const SITE = "https://github-readme-insight-terminal-asci.vercel.app";
const fileFor = (url) => cardFileName(url);

test("live card images point at local files; copyable snippets stay live", () => {
  const readme = [
    `[![mac](${SITE}/svg?user=torvalds&theme=mac)](${SITE}/)`,
    `<img src="${SITE}/svg/stats?user=torvalds&amp;theme=editor" alt="stats">`,
    `<source media="(prefers-color-scheme: dark)" srcset="${SITE}/svg/stats?user=a&theme=editor&scheme=dark" />`,
    "```markdown",
    `![x](${SITE}/svg/stats?user=YOUR_GITHUB_ID)`,
    "```",
    `Inline: \`![y](${SITE}/svg/streak?user=YOUR_ID)\``,
    `Plain link: [builder](${SITE}/)`
  ].join("\n");

  const { text, found } = localizeReadme(readme, fileFor);
  assert.deepEqual(found, [
    `${SITE}/svg?user=torvalds&theme=mac`,
    `${SITE}/svg/stats?user=torvalds&theme=editor`,
    `${SITE}/svg/stats?user=a&theme=editor&scheme=dark`
  ]);
  assert.match(text, /\[!\[mac\]\(images\/readme\/graph-mac-[0-9a-f]{8}\.svg\)\]/);
  assert.match(text, /<img src="images\/readme\/stats-editor-[0-9a-f]{8}\.svg" alt="stats">/);
  assert.match(text, /srcset="images\/readme\/stats-editor-[0-9a-f]{8}\.svg"/);
  assert.ok(text.includes(`![x](${SITE}/svg/stats?user=YOUR_GITHUB_ID)`));
  assert.ok(text.includes(`\`![y](${SITE}/svg/streak?user=YOUR_ID)\``));
  assert.ok(text.includes(`[builder](${SITE}/)`));
});

test("running it again changes nothing", () => {
  const once = localizeReadme(`![a](${SITE}/svg/htop?user=torvalds&theme=win98)`, fileFor).text;
  const twice = localizeReadme(once, fileFor);
  assert.equal(twice.text, once);
  assert.deepEqual(twice.found, []);
});

test("file names are stable per URL and name the card", () => {
  const url = `${SITE}/svg/top-lang?user=torvalds&theme=ubuntu&top=8`;
  assert.equal(cardFileName(url), cardFileName(url));
  assert.match(cardFileName(url), /^top-lang-ubuntu-[0-9a-f]{8}\.svg$/);
  assert.notEqual(cardFileName(url), cardFileName(`${url}&scale=0.6`));
  assert.match(cardFileName(`${SITE}/svg?user=torvalds`), /^graph-mac-/);
  assert.match(cardFileName(`${SITE}/?user=torvalds&theme=windows`), /^graph-windows-/);
});

test("a card URL renders with the same options the server would use", () => {
  assert.deepEqual(
    { ...requestFromUrl(`${SITE}/svg/git-log?user=@torvalds&theme=Ubuntu&lines=8&exclude=a,b`) },
    {
      ...requestFromUrl(`${SITE}/svg/git-log?user=torvalds&theme=ubuntu&lines=8&exclude=a,b`)
    }
  );
  const options = requestFromUrl(`${SITE}/svg/git-log?user=torvalds&theme=ubuntu&lines=8`);
  assert.equal(options.type, "git-log");
  assert.equal(options.themeName, "ubuntu");
  assert.equal(options.githubId, "torvalds");
  assert.equal(options.lines, 8);
  assert.equal(requestFromUrl(`${SITE}/svg?user=torvalds`).type, "graph");
});
