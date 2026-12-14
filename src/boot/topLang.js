// Boot theme, top languages: SMP bring-up, one CPU per language with a rect bar.
import { C, CW, FS, LH, PADX, consoleCard, esc, fitCols, ts } from "./kit.js";

const WIDTH = 720;
const BAR_COLS = 24;
const NAME_COLS = 12;
const BAR_X = PADX + (15 + 6 + NAME_COLS) * CW; // after the timestamp, "CPUi: " and the language name
const BAR_W = BAR_COLS * CW;

const num = (n) => Number(n.toFixed(2));

// One CPU line: text, a filled rect bar over a dotted dim track, then the percentage.
function cpuLine(i, row) {
  const pct = Math.max(0, Math.min(100, Number(row.pct ?? 0)));
  const color = row.color ?? C.text;
  const stamp = ts(0.0901 + i * 0.000021)[0];
  return {
    draw(y, delay) {
      const style = `style="animation-delay:${delay}s"`;
      const base = y + FS;
      const name = fitCols(row.language ?? row.label ?? "", NAME_COLS - 1).padEnd(NAME_COLS);
      return [
        `<g class="bt-in" ${style}>`,
        `<text x="${PADX}" y="${base}" xml:space="preserve"><tspan fill="${C.dim}">${esc(stamp)}</tspan><tspan fill="${C.text}">${esc(`CPU${i}: `)}</tspan><tspan fill="${color}" font-weight="700">${esc(name)}</tspan></text>`,
        `<line x1="${num(BAR_X)}" y1="${y + 9}" x2="${num(BAR_X + BAR_W)}" y2="${y + 9}" stroke="${C.dim}" stroke-width="2" stroke-dasharray="2 ${num(CW - 2)}"/>`,
        `<rect x="${num(BAR_X)}" y="${y + 4}" width="${num(BAR_W * pct / 100)}" height="10" fill="${color}"/>`,
        `<text x="${num(BAR_X + BAR_W + CW * 2)}" y="${base}" xml:space="preserve" fill="${C.text}">${esc(pct.toFixed(1).padStart(5))}%</text>`,
        "</g>"
      ].join("") + "\n";
    },
    h: LH
  };
}

export function renderBootTopLang(data, { githubId, scale, repoCount = 0 } = {}) {
  const user = data.login || githubId;
  const rows = Array.isArray(data.rows) ? data.rows : [];
  const lines = [[ts(0.090001), [`smpboot: detecting languages over ${repoCount} repos`]]];
  if (rows.length === 0) {
    const [message, hint] = data.emptyLines ?? ["No language data found", ""];
    lines.push([ts(0.0901), [fitCols(message, 80), C.warn]]);
    if (hint) lines.push([ts(0.09011), [fitCols(hint, 80), C.dim]]);
  }
  rows.forEach((row, i) => lines.push(cpuLine(i, row)));
  lines.push({ gap: 0.25, segs: [["smp: Brought up 1 node, "], [`${rows.length} language${rows.length === 1 ? "" : "s"}`, C.bright, true]] });
  return consoleCard({ lines, width: WIDTH, scale, title: `${user} - top languages`, label: `Top languages card for ${user}` });
}
