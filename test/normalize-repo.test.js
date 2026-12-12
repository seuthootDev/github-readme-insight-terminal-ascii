import assert from "node:assert/strict";
import { test } from "node:test";

import { parseCardOptions } from "../src/cardOptions.js";
import { normalizeRepo } from "../src/constants.js";
import { resolveContributorsRepo } from "../src/contributors.js";

const repo = "seuthootDev/github-readme-insight-terminal-ascii";

test("repository links supply the same repo and fallback user as owner/name", () => {
  for (const input of [
    repo,
    `https://github.com/${repo}`,
    `github.com/${repo}/`,
    `https://github.com/${repo}.git`,
    ` http://www.github.com/${repo}/tree/main `,
    `www.github.com/${repo}/issues/53`
  ]) {
    assert.equal(normalizeRepo(input), repo, input);
    const options = parseCardOptions({ repo: input });
    assert.equal(options.repo, repo, input);
    assert.equal(options.user, "seuthootDev", input);
    assert.deepEqual(resolveContributorsRepo("", input), {
      owner: "seuthootDev", name: "github-readme-insight-terminal-ascii"
    });
  }
});

test("a separate user works with a bare name and takes precedence over the repo owner", () => {
  const options = parseCardOptions({ user: "@octo", repo: "hello.world" });
  assert.equal(options.user, "octo");
  assert.equal(options.repo, "hello.world");
  assert.equal(parseCardOptions({ user: "octo", repo: `https://github.com/${repo}` }).user, "octo");
  assert.equal(parseCardOptions({}).repo, undefined);
});
