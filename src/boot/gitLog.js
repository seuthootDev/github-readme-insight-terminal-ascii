// Boot theme, git-log card: every recent commit is a service that "started" in the boot log.
import { C, CW, PADX, consoleCard, fitCols, ok, padCols, starting } from "./kit.js";
import { columnWidth } from "../constants.js";
import { relativeTime } from "../editor/kit.js";

const WIDTH = 760;
const COLS = Math.floor((WIDTH - 2 * PADX) / CW);
const TAG_COLS = 9; // "[  OK  ] "
const STARTED = "Started commit ";
const SHA_COLS = 7;
const REPO_MAX = 24;
const AGE_MIN = 4;

const repoLabel = (c, githubId) =>
  (String(c.ownerLogin).toLowerCase() === String(githubId).toLowerCase() ? c.repoName : c.repoFullName) ?? "";

export function renderBootGitLog(commits, { githubId, scale, lines = 8 } = {}) {
  const shown = (Array.isArray(commits) ? commits : []).slice(0, lines);
  const rows = shown.map((c) => ({ c, repo: repoLabel(c, githubId), age: relativeTime(c.date) }));
  const repoCols = Math.min(REPO_MAX, Math.max(0, ...rows.map((r) => columnWidth(r.repo))));
  const ageCols = Math.max(AGE_MIN, ...rows.map((r) => r.age.length));
  // The message takes whatever the tag, hash, repo and age leave on the line.
  const messageCols = COLS - TAG_COLS - STARTED.length - SHA_COLS - 1 - 1 - repoCols - 1 - ageCols;
  const body = rows.map(({ c, repo, age }) => [
    ...ok(), [STARTED], [String(c.sha).slice(0, SHA_COLS), C.warn], [" "],
    [padCols(fitCols(c.message || "(no message)", messageCols), messageCols)], [" "],
    [padCols(fitCols(repo, repoCols), repoCols), C.dim], [" "],
    [padCols(age, ageCols, true), C.dim]
  ]);
  const count = `${shown.length} commit${shown.length === 1 ? "" : "s"}`;
  const lineList = [
    starting("git-log.service", "Recent commits"),
    ...body,
    { gap: 0.25, segs: [...ok(), ["Finished "], ["git-log.service", C.bright, true], [` - ${count}.`]] }
  ];
  return consoleCard({ lines: lineList, width: WIDTH, scale, title: `${githubId} - git-log.service`, label: `GitHub recent commits for ${githubId}` });
}
