// Boot theme, contribution graph: a disk scan whose blocks (days) fill in week by week.
import { DAY_LABELS, NUM_WEEKS, addDays, dayTooltip, toIsoDate } from "../constants.js";
import { C, CW, PADX, consoleCard, esc, fitCols, ok, ts } from "./kit.js";
import { formatNumber } from "../win98/kit.js";

const WIDTH = 720;
const CELL = 10;
const STEP = 12;
const GRID_X = PADX + 38; // after the Mon/Wed/Fri labels
const GRID_H = 7 * STEP + 6;
const WEEK_DELAY = 0.012;
const COLS = Math.floor((WIDTH - 2 * PADX) / CW);
const STAMP_COLS = 15;
// Level 0 is a near-black block, then the GitHub green ramp.
const LEVELS = ["#1a1f1a", "#0e4429", "#006d32", "#26a641", "#39d353"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const num = (n) => Number(n.toFixed(3));
const plural = (n, word) => `${formatNumber(n)} ${word}${n === 1 ? "" : "s"}`;
// Quartiles of the busiest day, so even a quiet year uses the whole ramp.
const levelOf = (count, max) => (count > 0 ? Math.min(4, Math.ceil((count / max) * 4)) : 0);
const monthDay = (iso) => `${MONTHS[Number(iso.slice(5, 7)) - 1]} ${Number(iso.slice(8, 10))}`;

function gridBlock({ contributions, firstSunday, today }) {
  const days = [];
  let max = 0;
  let busiest = null;
  for (let col = 0; col < NUM_WEEKS; col += 1) {
    for (let row = 0; row < 7; row += 1) {
      const date = addDays(firstSunday, col * 7 + row);
      const iso = toIsoDate(date);
      const count = date > today ? 0 : (contributions[iso] ?? 0);
      days.push({ col, row, iso, count });
      if (count > max) { max = count; busiest = { iso, count }; }
    }
  }
  const draw = (y, delay) => {
    let svg = "";
    ["Mon", "", "Wed", "", "Fri", "", ""].forEach((label, row) => {
      if (label) svg += `<text x="${PADX}" y="${y + row * STEP + 9}" class="bt-in" style="animation-delay:${num(delay)}s" fill="${C.dim}" font-size="10">${label}</text>\n`;
    });
    for (const { col, row, iso, count } of days) {
      svg += `<rect class="bt-in" style="animation-delay:${num(delay + col * WEEK_DELAY)}s" x="${GRID_X + col * STEP}" y="${y + row * STEP}" width="${CELL}" height="${CELL}" rx="1" fill="${LEVELS[levelOf(count, max)]}"><title>${esc(dayTooltip(iso, DAY_LABELS[row], count))}</title></rect>\n`;
    }
    return svg;
  };
  return { block: { h: GRID_H, draw }, busiest };
}

export function renderBootGraph({ contributions, total, firstSunday, today }, { githubId, scale } = {}) {
  const { block, busiest } = gridBlock({ contributions, firstSunday, today });
  const summary = `contrib: ${plural(total, "contribution")}${busiest ? `, busiest day ${formatNumber(busiest.count)} (${monthDay(busiest.iso)})` : ""}, 0 bad blocks`;
  const lines = [
    [ts(0.300112), [`contrib: scanning ${NUM_WEEKS * 7} days in ${NUM_WEEKS} blocks...`]],
    { gap: 0.1, ...block },
    { gap: 0.3, segs: [ts(0.931877), [fitCols(summary, COLS - STAMP_COLS)]] },
    [...ok(), ["Finished "], ["contrib-scan.service", C.bright, true], ["."]]
  ];
  return consoleCard({ lines, width: WIDTH, scale, title: `${githubId} - contrib-scan.service`, label: `GitHub contribution graph for ${githubId}` });
}
