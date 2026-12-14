// Boot theme, htop card: `systemctl list-units --type=repo`, one unit per repository.
import { C, CW, PADX, consoleCard, fitCols, padCols, prompt } from "./kit.js";
import { formatUptime } from "../htop.js";

const WIDTH = 800;
const COLS = Math.floor((WIDTH - 2 * PADX) / CW);
const DAY = 86400000;
const UNIT_COLS = 28;
const STAR_COLS = 5;
// "● " + unit + " " + "loaded  " + ACTIVE + SUB + stars + gap
const HEAD = [["  ", 2], ["UNIT", UNIT_COLS + 1], ["LOAD    ", 8], ["ACTIVE   ", 9], ["SUB       ", 10]];
const DESC_COLS = COLS - HEAD.reduce((n, [, w]) => n + w, 0) - STAR_COLS - 2;

// running = pushed within 30 days, idle = within a year, dead = older or archived.
export function subState(row, now) {
  if (row.state === "Z") return ["dead", C.dim];
  const age = now - (row.pushedAt || 0);
  if (row.pushedAt && age <= 30 * DAY) return ["running", C.ok];
  if (row.pushedAt && age <= 365 * DAY) return ["idle", C.warn];
  return ["dead", C.dim];
}

export function renderBootHtop(model, { githubId, scale } = {}) {
  const rows = Array.isArray(model.rows) ? model.rows : [];
  const now = model.now ?? Date.now();
  const lines = [
    prompt("systemctl list-units --type=repo"),
    { gap: 0.3, segs: [[`${HEAD.map(([t, w]) => padCols(t, w)).join("")}${padCols("★", STAR_COLS, true)}  DESCRIPTION`, C.bright, true]] }
  ];
  if (rows.length === 0) lines.push([["  No repositories found.", C.dim]]);
  for (const row of rows) {
    const [sub, color] = subState(row, now);
    lines.push([
      ["● ", color],
      [padCols(fitCols(`${row.name}.repo`, UNIT_COLS), UNIT_COLS + 1)],
      ["loaded  "],
      [padCols(sub === "dead" ? "inactive" : "active", 9), color],
      [padCols(sub, 10), color],
      [padCols(fitCols(String(row.res ?? 0), STAR_COLS), STAR_COLS, true)],
      ["  "],
      row.description ? [fitCols(row.description, DESC_COLS), C.dim] : ["", C.dim]
    ]);
  }
  const load = (model.load ?? [0, 0, 0]).map((n) => n.toFixed(2)).join(" ");
  const footer = `${rows.length} loaded unit${rows.length === 1 ? "" : "s"} listed. Load average: ${load} events/day, up ${formatUptime(model.uptimeMs ?? 0)}`;
  lines.push({ gap: 0.25, segs: [[fitCols(footer, COLS), C.dim]] });
  const user = model.login || githubId;
  return consoleCard({ lines, width: WIDTH, scale, title: `${user} - repo units`, label: `htop card for ${user}: ${model.tasks ?? rows.length} repositories` });
}
