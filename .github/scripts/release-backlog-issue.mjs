// Opens the next drafted issue from .github/issue-backlog/ (files sorted by name).
// A draft counts as published once an issue with the same title exists, so the
// workflow never needs to push to the repo. DRY_RUN=1 only prints what it would do.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const BACKLOG_DIR = fileURLToPath(new URL("../issue-backlog/", import.meta.url));
const repo = process.env.GITHUB_REPOSITORY;
const token = process.env.GH_TOKEN;
const count = Math.max(1, Number.parseInt(process.env.ISSUES_PER_RUN ?? "1", 10) || 1);
const dryRun = process.env.DRY_RUN === "1";

function parseDraft(text) {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/.exec(text);
  if (!match) throw new Error("draft needs a --- front matter block");
  const meta = {};
  for (const line of match[1].split(/\r?\n/)) {
    const i = line.indexOf(":");
    if (i > 0) meta[line.slice(0, i).trim()] = line.slice(i + 1).trim().replace(/^"(.*)"$/, "$1");
  }
  if (!meta.title) throw new Error("draft is missing a title");
  const labels = (meta.labels ?? "").split(",").map((l) => l.trim()).filter(Boolean);
  return { title: meta.title, labels, body: match[2].trim() + "\n" };
}

async function github(path, init = {}) {
  const res = await fetch(`https://api.github.com${path}`, {
    ...init,
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${token}`,
      "X-GitHub-Api-Version": "2022-11-28",
      ...(init.body ? { "Content-Type": "application/json" } : {})
    }
  });
  if (!res.ok) throw new Error(`${init.method ?? "GET"} ${path}: HTTP ${res.status} ${await res.text()}`);
  return res.json();
}

async function existingTitles() {
  const titles = new Set();
  for (let page = 1; page <= 10; page += 1) {
    const items = await github(`/repos/${repo}/issues?state=all&per_page=100&page=${page}`);
    for (const item of items) titles.add(item.title.trim());
    if (items.length < 100) break;
  }
  return titles;
}

async function main() {
  if (!repo || !token) throw new Error("GITHUB_REPOSITORY and GH_TOKEN are required");
  const files = readdirSync(BACKLOG_DIR).filter((f) => f.endsWith(".md") && f !== "README.md").sort();
  const titles = await existingTitles();
  const pending = files
    .map((file) => ({ file, ...parseDraft(readFileSync(join(BACKLOG_DIR, file), "utf8")) }))
    .filter((draft) => !titles.has(draft.title));

  console.log(`${pending.length} of ${files.length} drafts not published yet`);
  for (const draft of pending.slice(0, count)) {
    if (dryRun) {
      console.log(`[dry run] would open "${draft.title}" (${draft.file}) with labels ${draft.labels.join(", ")}`);
      continue;
    }
    const issue = await github(`/repos/${repo}/issues`, {
      method: "POST",
      body: JSON.stringify({ title: draft.title, body: draft.body, labels: draft.labels })
    });
    console.log(`opened #${issue.number} "${draft.title}" from ${draft.file}`);
  }
  if (pending.length <= count) console.log("Backlog is empty after this run; add new drafts to keep issues coming.");
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
