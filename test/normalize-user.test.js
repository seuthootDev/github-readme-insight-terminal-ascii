// user= / --user accept the handle, "@handle" or a GitHub profile URL.
import assert from "node:assert/strict";
import { test } from "node:test";

import { parseCardOptions } from "../src/cardOptions.js";
import { normalizeUser } from "../src/constants.js";

test("normalizeUser strips @, GitHub profile URLs and whitespace", () => {
  for (const input of [
    "@torvalds",
    "https://github.com/torvalds",
    "http://github.com/torvalds",
    "HTTPS://GitHub.com/torvalds",
    "github.com/torvalds/",
    " torvalds ",
    " https://github.com/torvalds/ ",
    "https://www.github.com/torvalds",
    "https://github.com/torvalds?tab=repositories",
    "github.com/torvalds#readme",
    "https://github.com/torvalds/linux",
    "https://github.com/torvalds/?tab=repositories",
    "www.github.com/torvalds/"
  ]) {
    assert.equal(normalizeUser(input), "torvalds", JSON.stringify(input));
  }
});

test("normalizeUser leaves a plain username alone", () => {
  assert.equal(normalizeUser("torvalds"), "torvalds");
  assert.equal(normalizeUser("Some-User"), "Some-User");
});

test("normalizeUser turns missing input into an empty string", () => {
  assert.equal(normalizeUser(undefined), "");
  assert.equal(normalizeUser(null), "");
  assert.equal(normalizeUser("   "), "");
});

test("user= with a pasted profile URL reaches the cards as the bare login", () => {
  assert.equal(parseCardOptions({ user: "https://github.com/torvalds?tab=repositories" }).user, "torvalds");
  // A URL with no login left in it falls back to the repo owner like an empty user= does.
  assert.equal(parseCardOptions({ user: "https://www.github.com/?tab=repositories", repo: "torvalds/linux" }).user, "torvalds");
});
