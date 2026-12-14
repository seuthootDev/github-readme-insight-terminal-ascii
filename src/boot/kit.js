// Shared drawing kit for theme=boot: every card is a Linux boot log on a black console. Lines are
// arrays of [text, colour, bold] segments that fade in one after another (CSS only, so it also
// animates inside an <img>); rect graphics (bars, grids) come in through `draw` blocks.
import { columnWidth, truncateColumns } from "../constants.js";
import { esc, resolveScale } from "../editor/kit.js";
import { formatNumber } from "../win98/kit.js";

export { esc, resolveScale };

export const C = {
  bg: "#0c0c0c", text: "#c8c8c8", dim: "#6e6e6e", bright: "#ffffff",
  ok: "#3fd14f", fail: "#ff4d4d", warn: "#f5c542", blue: "#5fa8ff", cyan: "#4fd6d6", magenta: "#d67bff"
};
// GitHub's contribution ramp on the black console: level 0 is a near-black block, level 3 the bar green.
export const GRAPH_LEVELS = ["#1a1f1a", "#0e4429", "#006d32", "#26a641", "#39d353"];
export const GRAPH_GREEN = GRAPH_LEVELS[3];
export const FONT = "'DejaVu Sans Mono', Consolas, Menlo, monospace";
export const FS = 13, LH = 18, PADX = 16, PADY = 18;
export const CW = 7.8; // width of one terminal column, in px
export const STAMP_COLS = 15; // "[   612.004213] "
export const cols = (width) => Math.floor((width - 2 * PADX) / CW); // terminal columns of a card

export const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export const plural = (n, word) => `${formatNumber(n)} ${word}${n === 1 ? "" : "s"}`;
// Repo shown in a list: bare name for the user's own repos, owner/name for the rest.
export const repoLabel = (item, githubId) =>
  (String(item.ownerLogin).toLowerCase() === String(githubId).toLowerCase() ? item.repoName : item.repoFullName) ?? "";

const seg = (text, color = C.text, bold) => [text, color, bold];

// "[   612.004213] " kernel timestamp
export const ts = (seconds) => seg(`[${seconds.toFixed(6).padStart(12)}] `, C.dim);
const tag = (label, color) => [seg("[", C.text), seg(label, color), seg("] ", C.text)];
export const ok = () => tag("  OK  ", C.ok);
export const wait = () => tag(" WAIT ", C.warn);
export const fail = () => tag("FAILED", C.fail);
export const starting = (unit, desc) => [
  seg("         Starting "), seg(unit, C.bright, true), seg(` - ${desc}...`)
];
export const prompt = (cmd) => [seg("$ ", C.ok), seg(cmd)];

export const fitCols = (text, cols) => truncateColumns(text, Math.max(1, cols));
// Greedy word wrap by terminal columns into at most `maxLines` lines (the first has `firstCols`
// columns, the rest `cols`); a word wider than a line is split, and what does not fit ends in "…".
export function wrapCols(text, firstCols, cols, maxLines) {
  const lines = [];
  let rest = String(text).trim();
  while (rest && lines.length < maxLines) {
    const room = Math.max(1, lines.length ? cols : firstCols);
    if (lines.length === maxLines - 1 || columnWidth(rest) <= room) {
      lines.push(fitCols(rest, room));
      break;
    }
    let cut = 0, width = 0, space = -1;
    for (const ch of rest) {
      const w = columnWidth(ch);
      if (width + w > room) break;
      width += w;
      cut += ch.length;
      if (ch === " ") space = cut;
    }
    const at = space > 0 ? space : Math.max(cut, 1);
    lines.push(rest.slice(0, at).trimEnd());
    rest = rest.slice(at).trimStart();
  }
  return lines;
}

// Pads (left-aligned, or right-aligned with `right`) to `cols` terminal columns; CJK counts as two.
export const padCols = (text, cols, right = false) => {
  const gap = " ".repeat(Math.max(0, cols - columnWidth(text)));
  return right ? gap + text : text + gap;
};

// Shows the final frame; shared by the reduced-motion block and animate=0 (STATIC_CSS).
const STATIC_RULES = " .bt-in, .bt-cur { animation: none !important; opacity: 1 !important; } ";

export const ANIM_CSS = `
  .bt-in { opacity: 0; animation: bt-in 0.01s linear forwards; }
  @keyframes bt-in { to { opacity: 1; } }
  .bt-cur { opacity: 0; animation: bt-blink 1.1s steps(1) infinite; }
  @keyframes bt-blink { 0%, 50% { opacity: 1; } 51%, 100% { opacity: 0; } }
  @media (prefers-reduced-motion: reduce) {${STATIC_RULES}}`;

export const STATIC_CSS = STATIC_RULES;

export const num = (n) => Number(n.toFixed(2));
export const pad2 = (n) => String(n).padStart(2, "0");
export const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// One fading text line from segments; draw blocks use it for the text half of a row.
export function textLine(segs, y, delay) {
  const spans = segs.map(([s, c = C.text, b]) => `<tspan fill="${c}"${b ? ' font-weight="700"' : ""}>${esc(s)}</tspan>`).join("");
  return `<text x="${PADX}" y="${y + FS}" class="bt-in" style="animation-delay:${num(delay)}s" xml:space="preserve">${spans}</text>\n`;
}

// lines: Seg[] | { segs?, gap?, h?, draw?(y, delay) } ; gap = seconds before the line appears.
export function consoleCard({ lines, width, scale, title, label, cursor = false, start = 0.15, step = 0.08 }) {
  let t = start;
  let y = PADY;
  let body = "";
  let lastCols = 0;
  for (const line of lines) {
    const o = Array.isArray(line) ? { segs: line } : line;
    t += o.gap ?? step;
    if (o.draw) {
      body += o.draw(y, num(t));
      y += o.h ?? LH;
      continue;
    }
    const segs = o.segs ?? [];
    body += textLine(segs, y, t);
    lastCols = segs.reduce((n, s) => n + columnWidth(s[0]), 0);
    y += o.h ?? LH;
  }
  const height = y + PADY - 4;
  if (cursor) {
    const cy = y - LH + 2;
    body += `<rect class="bt-cur" style="animation-delay:${num(t + 0.15)}s" x="${num(PADX + lastCols * CW + 1)}" y="${cy}" width="8" height="${FS + 1}" fill="${C.text}"/>\n`;
  }
  const s = resolveScale(scale);
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    `<svg xmlns="http://www.w3.org/2000/svg" width="${num(width * s)}" height="${num(height * s)}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(label)}" font-family="${FONT}" font-size="${FS}">`,
    `<title>${esc(title)}</title>`,
    `<style>${ANIM_CSS}</style>`,
    `<rect width="${width}" height="${height}" rx="8" fill="${C.bg}"/>`,
    body.trimEnd(),
    "</svg>"
  ].join("\n");
}
