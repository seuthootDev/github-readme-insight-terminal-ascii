// Boot theme, ascii avatar: an initramfs splash that prints the avatar art the card computed.
import { C, CW, FS, PADX, STAMP_COLS, cols, consoleCard, esc, fitCols, num, ts } from "./kit.js";

const MIN_WIDTH = 720;
const ART_LH = CW / 0.58; // the art grid samples 0.58 rows per column, so cells are drawn that tall
const ART_STEP = 0.03;
const TONES = [C.bright, C.text, C.dim]; // mono mode: top, middle and bottom third of the portrait

// One <text> per run of same-coloured cells, pinned to its columns; blanks are never emitted.
function artRow(cells, fallback) {
  let out = "";
  let run = "";
  let fill = null;
  let start = 0;
  const flush = (end) => {
    if (run) out += `<text x="${num(PADX + start * CW)}" y="@Y@" fill="${fill}" textLength="${num((end - start) * CW)}" lengthAdjust="spacingAndGlyphs" xml:space="preserve">${esc(run)}</text>`;
    run = "";
  };
  cells.forEach((cell, i) => {
    const next = cell.ch === " " ? null : (cell.fill ?? fallback);
    if (next !== fill || !next) flush(i);
    if (next && !run) start = i;
    fill = next;
    if (next) run += cell.ch;
  });
  flush(cells.length);
  return out;
}

export function renderBootAscii(art, { githubId, scale, color = false } = {}) {
  const rows = Array.isArray(art) ? art : [];
  const artCols = Math.max(0, ...rows.map((r) => r.length));
  const width = Math.max(MIN_WIDTH, Math.ceil(2 * PADX + artCols * CW));
  const budget = cols(width) - STAMP_COLS;
  const portrait = rows.map((cells, i) => ({
    gap: ART_STEP,
    h: ART_LH,
    draw: (y, delay) => `<g class="bt-in" style="animation-delay:${num(delay)}s">${artRow(cells.map((c) => (color ? c : { ...c, fill: null })), TONES[Math.min(2, Math.floor((i * 3) / rows.length))]).replaceAll("@Y@", num(y + FS))}</g>\n`
  }));
  const lines = [
    [ts(1.20441), [fitCols(`Loading initial ramdisk for ${githubId} ...`, budget)]],
    ...portrait,
    { gap: 0.2, segs: [ts(1.39882), [`fb0: ${artCols}x${rows.length} ASCII framebuffer, avatar ready`]] }
  ];
  return consoleCard({ lines, width, scale, title: `${githubId} - initramfs`, label: `ASCII avatar of ${githubId}` });
}
