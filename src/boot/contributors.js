// Boot theme, contributors card: `loginctl list-users`, a round avatar and a log-scaled bar per person.
import { C, CW, LH, PADX, consoleCard, fitCols, num, padCols, prompt, textLine } from "./kit.js";
import { formatNumber } from "../win98/kit.js";

const WIDTH = 720;
const COLS = Math.floor((WIDTH - 2 * PADX) / CW);
const UID_COL = 4; // the avatar sits in the first four columns
const USER_COL = 10;
const USER_COLS = 20;
const COMMIT_COL = USER_COL + USER_COLS + 1;
const COMMIT_COLS = 7; // "COMMITS"
const BAR_COL = COMMIT_COL + COMMIT_COLS + 2;
const BAR_MAX = COLS - BAR_COL;
const AVATAR_R = 7;

// The most common cell colour of the avatar art; an empty ring when it failed to load.
function dominantColor(grid) {
  const counts = new Map();
  for (const cell of (grid ?? []).flat()) {
    if (cell?.fill) counts.set(cell.fill, (counts.get(cell.fill) ?? 0) + 1);
  }
  let best = null;
  for (const [fill, n] of counts) if (!best || n > best[1]) best = [fill, n];
  return best?.[0] ?? null;
}

function userLine(person, grid, i) {
  const commits = Math.max(0, Number(person.commits) || 0);
  const units = Math.min(BAR_MAX, Math.max(1, Math.round(Math.log2(commits + 1) * 3)));
  const color = dominantColor(grid);
  const segs = [
    [" ".repeat(UID_COL)],
    [padCols(String(1000 + i), USER_COL - UID_COL), C.dim],
    [padCols(fitCols(person.login ?? "", USER_COLS), USER_COLS + 1), C.bright],
    [padCols(fitCols(formatNumber(commits), COMMIT_COLS), COMMIT_COLS, true)]
  ];
  return {
    h: LH,
    draw: (y, delay) => {
      const at = `class="bt-in" style="animation-delay:${num(delay)}s"`;
      const ring = color ? `fill="${color}"` : `fill="none" stroke="${C.dim}"`;
      return `<circle ${at} cx="${PADX + 8}" cy="${y + 9}" r="${AVATAR_R}" ${ring}/>\n${textLine(segs, y, delay)}`
        + `<rect ${at} x="${num(PADX + BAR_COL * CW)}" y="${y + 4}" width="${num(units * CW)}" height="10" fill="${C.ok}"/>\n`;
    }
  };
}

export function renderBootContributors({ owner, name }, people, grids, { scale } = {}) {
  const repo = fitCols(`${owner}/${name}`, COLS - 36);
  const lines = [
    prompt(`loginctl list-users --repo ${repo}`),
    { gap: 0.3, segs: [[" ".repeat(UID_COL) + padCols("UID", USER_COL - UID_COL) + padCols("USER", USER_COLS + 1) + "COMMITS", C.bright, true]] },
    ...(people.length === 0 ? [[["No contributors found.", C.dim]]] : people.map((person, i) => userLine(person, grids[i], i))),
    { gap: 0.25, segs: [[`${people.length} user${people.length === 1 ? "" : "s"} listed.`, C.dim]] }
  ];
  return consoleCard({ lines, width: WIDTH, scale, title: `${owner}/${name} - loginctl`, label: `Contributors of ${owner}/${name}` });
}
