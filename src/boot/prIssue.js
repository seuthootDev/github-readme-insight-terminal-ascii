// Boot theme, pr-issue card: pull requests and issues as unit results (OK / WAIT / FAILED).
import { C, CW, PADX, consoleCard, fail, fitCols, ok, padCols, starting, wait } from "./kit.js";
import { columnWidth } from "../constants.js";

const WIDTH = 760;
const COLS = Math.floor((WIDTH - 2 * PADX) / CW);
const TAG_COLS = 9; // "[  OK  ] "
const KIND_COLS = 6; // "ISSUE "
const STATE_COLS = 7; // "merged "
const REPO_MAX = 28;

const STATES = {
  merged: [ok, C.magenta],
  open: [wait, C.ok],
  draft: [wait, C.dim],
  closed: [fail, C.fail]
};

const repoLabel = (item, githubId) =>
  (String(item.ownerLogin).toLowerCase() === String(githubId).toLowerCase() ? item.repoName : item.repoFullName) ?? "";

export function renderBootPrIssue(items, { githubId, scale, lines = 8 } = {}) {
  const shown = (Array.isArray(items) ? items : []).slice(0, lines);
  const numCols = Math.max(0, ...shown.map((i) => `#${i.number}`.length)) + 1;
  const repoCols = Math.min(REPO_MAX, Math.max(0, ...shown.map((i) => columnWidth(repoLabel(i, githubId)))));
  const titleCols = COLS - TAG_COLS - KIND_COLS - numCols - STATE_COLS - repoCols - 1;
  const body = shown.map((item) => {
    const [tag, stateColor] = STATES[item.state] ?? STATES.open;
    return [
      ...tag(),
      [padCols(item.kind === "PR" ? "PR" : "ISSUE", KIND_COLS), C.dim],
      [padCols(`#${item.number}`, numCols), C.warn],
      [padCols(item.state, STATE_COLS), stateColor],
      [padCols(fitCols(item.title || "(untitled)", titleCols), titleCols + 1), item.state === "closed" ? C.dim : C.text],
      [fitCols(repoLabel(item, githubId), repoCols), C.dim]
    ];
  });
  const lineList = [
    starting("pr-issue.service", "Pull requests & issues"),
    ...(body.length > 0 ? body : [[["         No pull requests or issues found.", C.dim]]])
  ];
  return consoleCard({ lines: lineList, width: WIDTH, scale, title: `${githubId} - pr-issue.service`, label: `GitHub pull requests and issues for ${githubId}` });
}
