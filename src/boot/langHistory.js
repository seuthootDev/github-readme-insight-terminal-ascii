// Boot theme, language history: `journalctl --list-boots`, one boot per year with a stacked share bar.
import { C, CW, FS, LH, PADX, consoleCard, esc, fitCols, padCols, prompt } from "./kit.js";
import { columnWidth } from "../constants.js";

const WIDTH = 760;
const OTHER = "Other";
const IDX_COLS = 4, YEAR_COLS = 6, LANG_COLS = 22;
const BAR_X = PADX + (IDX_COLS + 2 + YEAR_COLS + 2 * LANG_COLS) * CW;
const BAR_W = 30 * CW;

const num = (n) => Number(n.toFixed(2));
const pct = (count, total) => Math.round((count / total) * 100);

// The two biggest named languages of a year, as [name, count], biggest first.
function topTwo(row) {
  const named = Object.entries(row.byLanguage ?? {}).filter(([name, count]) => name !== OTHER && count > 0);
  const list = named.length > 0 ? named : Object.entries(row.byLanguage ?? {}).filter(([, count]) => count > 0);
  return list.sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 2);
}

function yearLine(row, idx, colorOf) {
  const [first, second] = topTwo(row);
  const cell = (entry) => {
    if (!entry) return { text: padCols("", LANG_COLS), color: C.dim };
    const share = ` ${pct(entry[1], row.total)}%`;
    return { text: padCols(fitCols(entry[0], LANG_COLS - 1 - columnWidth(share)) + share, LANG_COLS), color: colorOf(entry[0]) };
  };
  const [a, b] = [cell(first), cell(second)];
  const lead = `${padCols(String(idx), IDX_COLS, true)}  ${padCols(String(row.year), YEAR_COLS)}  `;
  return {
    h: LH,
    draw(y, delay) {
      const base = y + FS;
      let svg = `<g class="bt-in" style="animation-delay:${delay}s">`;
      if (row.total <= 0 || !first) {
        svg += `<text x="${PADX}" y="${base}" xml:space="preserve"><tspan fill="${C.text}">${esc(lead)}</tspan><tspan fill="${C.dim}">no commits</tspan></text>`;
      } else {
        svg += `<text x="${PADX}" y="${base}" xml:space="preserve"><tspan fill="${C.text}">${esc(lead)}</tspan><tspan fill="${a.color}">${esc(a.text)}</tspan><tspan fill="${b.color}">${esc(b.text)}</tspan></text>`;
        let running = 0;
        for (const [language, count] of row.segments ?? []) {
          const x0 = BAR_X + (running / row.total) * BAR_W;
          running += count;
          const x1 = BAR_X + (running / row.total) * BAR_W;
          svg += `<rect x="${num(x0)}" y="${y + 4}" width="${num(Math.max(0, x1 - x0 - 1))}" height="10" fill="${colorOf(language)}"/>`;
        }
      }
      return `${svg}</g>\n`;
    }
  };
}

// model: { rows (with segments), colors, legend, mover, yearCount } as the editor card gets it.
export function renderBootLangHistory({ rows, colors, mover }, { githubId, scale } = {}) {
  const years = Array.isArray(rows) ? rows : [];
  const colorOf = (language) => (language === OTHER ? C.dim : (colors?.[language] ?? C.text));
  const lines = [
    prompt("journalctl --list-boots"),
    { gap: 0.3, segs: [[`${padCols("IDX", IDX_COLS, true)}  ${padCols("YEAR", YEAR_COLS)}  ${padCols("TOP LANGUAGE", LANG_COLS)}${padCols("SECOND", LANG_COLS)}SHARE`, C.bright, true]] }
  ];
  if (years.length === 0) lines.push([["No commit history found.", C.dim]]);
  years.forEach((row, i) => lines.push(yearLine(row, i - (years.length - 1), colorOf)));
  if (mover) {
    const first = years.findIndex((row) => row.year === mover.since);
    const sign = mover.delta > 0 ? "+" : "";
    const boots = first >= 0 ? ` (boot ${first - (years.length - 1)} → 0)` : "";
    const cols = Math.floor((WIDTH - 2 * PADX) / CW);
    const tail = ` ${sign}${Math.round(mover.delta)}% since ${mover.since}${boots}`;
    lines.push({ gap: 0.25, segs: [["Biggest shift: "], [fitCols(mover.language, cols - 15 - columnWidth(tail)), C.bright, true], [tail]] });
  }
  return consoleCard({ lines, width: WIDTH, scale, title: `${githubId} - language history`, label: `Language history card for ${githubId}` });
}
