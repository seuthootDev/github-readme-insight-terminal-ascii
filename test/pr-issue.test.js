import test from "node:test";
import assert from "node:assert/strict";

import { buildSearchQuery, buildPrIssueCommand, normalizePrIssueState } from "../src/prIssue.js";

test("buildSearchQuery filters pr-issue results by state", () => {
  assert.equal(buildSearchQuery("octocat", "open"), "author:octocat is:public is:open");
  assert.equal(buildSearchQuery("octocat", "closed"), "author:octocat is:public is:closed");
  assert.equal(buildSearchQuery("octocat", "merged"), "author:octocat is:public is:pr is:merged");
});

test("unknown and missing pr-issue states are ignored", () => {
  assert.equal(normalizePrIssueState("bogus"), undefined);
  assert.equal(buildSearchQuery("octocat", "bogus"), "author:octocat is:public");
  assert.equal(buildSearchQuery("octocat"), "author:octocat is:public");
});

test("pr-issue command matches the selected state", () => {
  assert.match(buildPrIssueCommand("octocat", 8, "open"), /--state=open/);
  assert.match(buildPrIssueCommand("octocat", 8, "closed"), /--state=closed/);
  assert.match(buildPrIssueCommand("octocat", 8, "merged"), /gh search prs/);
});
