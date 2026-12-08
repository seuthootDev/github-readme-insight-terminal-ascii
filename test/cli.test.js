// CLI checks that don't need GitHub: --type validation, default file names and the skills card.
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { after, test } from "node:test";
import { fileURLToPath } from "node:url";

import { parseCardOptions } from "../src/cardOptions.js";

const CLI = join(dirname(fileURLToPath(import.meta.url)), "..", "src", "cli.js");
const workDir = mkdtempSync(join(tmpdir(), "cli-test-"));

after(() => rmSync(workDir, { recursive: true, force: true }));

function runCli(args) {
  return new Promise((resolve) => {
    execFile(process.execPath, [CLI, ...args], { cwd: workDir }, (error, stdout, stderr) => {
      resolve({ code: error ? error.code : 0, stdout, stderr });
    });
  });
}

test("unknown --type exits 1 and lists the available types", async () => {
  const { code, stderr } = await runCli(["--user", "someone", "--type", "nope"]);
  assert.equal(code, 1);
  assert.match(stderr, /Unknown type: nope/);
  assert.match(stderr, /graph, stats, top-lang/);
});

test("--user is still required for GitHub cards", async () => {
  const { code, stdout } = await runCli(["--type", "stats"]);
  assert.equal(code, 1);
  assert.match(stdout, /Usage:/);
});

test("skills needs no --user and defaults to <type>_<theme>.svg", async () => {
  const { code, stdout } = await runCli(["--type", "skills", "-i", "js,ts", "--theme", "ubuntu"]);
  assert.equal(code, 0);
  assert.match(stdout, /Saved SVG: .*skills_ubuntu\.svg/);
  const svg = readFileSync(join(workDir, "skills_ubuntu.svg"), "utf8");
  assert.match(svg, /aria-label="Skills: JavaScript, TypeScript"/);
  // Only the graph prints the coloured terminal preview.
  assert.doesNotMatch(stdout, /contributions in the last year/);
});

test("--output overrides the default file name", async () => {
  const { code } = await runCli(["--type", "skills", "--icons", "docker", "--output", "custom.svg"]);
  assert.equal(code, 0);
  assert.ok(existsSync(join(workDir, "custom.svg")));
});

test("card options parse and clamp like the URL parameters", () => {
  const options = parseCardOptions({ repo: "octo/cat", top: "99", color: "1", labels: "0", exclude: "Me/Dotfiles,blog", scheme: "LIGHT" });
  assert.equal(options.user, "octo");
  assert.equal(options.topN, 12);
  assert.equal(options.color, true);
  assert.equal(options.labels, false);
  assert.deepEqual(options.excludeRepos, ["dotfiles", "blog"]);
  assert.equal(options.scheme, "light");
});

test("animate turns off only for 0 / false / off", () => {
  for (const value of ["0", "false", "OFF", " off "]) assert.equal(parseCardOptions({ animate: value }).animate, false, value);
  for (const value of [undefined, "", "1", "true", "on", "nope"]) assert.equal(parseCardOptions({ animate: value }).animate, undefined, String(value));
});
