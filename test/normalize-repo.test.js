// repo= accepts owner/name, a bare name, or a pasted github.com repository URL.
import assert from "node:assert/strict";
import { test } from "node:test";

import { parseCardOptions } from "../src/cardOptions.js";
import { normalizeRepo } from "../src/constants.js";

const OWNER = "seuthootDev";
const NAME = "github-readme-insight-terminal-ascii";
const FULL = `${OWNER}/${NAME}`;

test("normalizeRepo leaves owner/name and a bare name alone", () => {
  assert.equal(normalizeRepo(FULL), FULL);
  assert.equal(normalizeRepo(NAME), NAME);
});

test("normalizeRepo strips github.com URLs, .git and trailing slashes", () => {
  for (const input of [
    `https://github.com/${FULL}`,
    `http://github.com/${FULL}`,
    `github.com/${FULL}`,
    `www.github.com/${FULL}`,
    `https://www.github.com/${FULL}/`,
    `https://github.com/${FULL}.git`,
    `${FULL}.git`,
    `${FULL}/`,
    ` https://github.com/${FULL} `,
    `https://github.com/${FULL}/tree/main`
  ]) {
    assert.equal(normalizeRepo(input), FULL, JSON.stringify(input));
  }
});

test("normalizeRepo turns missing input into an empty string", () => {
  assert.equal(normalizeRepo(undefined), "");
  assert.equal(normalizeRepo(null), "");
  assert.equal(normalizeRepo("   "), "");
});

test("parseCardOptions derives the owner from every repo URL form", () => {
  for (const repo of [
    FULL,
    `https://github.com/${FULL}`,
    `github.com/${FULL}`,
    `https://github.com/${FULL}.git`,
    `https://github.com/${FULL}/tree/main`
  ]) {
    const options = parseCardOptions({ repo });
    assert.equal(options.user, OWNER, repo);
    assert.equal(options.repo, FULL, repo);
  }
});

test("parseCardOptions keeps a bare name with an explicit user", () => {
  const options = parseCardOptions({ repo: NAME, user: OWNER });
  assert.equal(options.user, OWNER);
  assert.equal(options.repo, NAME);
});
