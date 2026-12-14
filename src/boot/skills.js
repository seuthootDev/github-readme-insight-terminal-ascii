// Boot theme, skills card: `modprobe` loading one kernel module per icon, a brand-colour tile beside each.
import { C, CW, FS, LH, PADX, consoleCard, fail, fitCols, num, ok, prompt, textLine } from "./kit.js";

const WIDTH = 720;
const COLS = Math.floor((WIDTH - 2 * PADX) / CW);
const TAG_COLS = 9; // "[  OK  ] "
const TILE = 13;
const TILE_X = PADX + TAG_COLS * CW + 1;
const NAME_PREFIX = "   Loaded kernel module ";

// Near-black brand colours (Rust, Next.js...) would vanish on the black console.
function tileColor(hex) {
  const n = Number.parseInt(hex, 16);
  const lum = (0.2126 * (n >> 16) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255;
  return lum < 0.25 ? C.dim : `#${hex}`;
}

function moduleLine(icon) {
  const name = fitCols(`${icon.slug}.ko`, COLS - TAG_COLS - NAME_PREFIX.length);
  const segs = [...ok(), [NAME_PREFIX], [name, C.bright, true]];
  return {
    h: LH,
    draw: (y, delay) => `<rect class="bt-in" style="animation-delay:${num(delay)}s" x="${num(TILE_X)}" y="${y + 2}" width="${TILE}" height="${TILE}" rx="2" fill="${tileColor(icon.hex)}"/>\n${textLine(segs, y, delay)}`
  };
}

export function renderBootSkills(icons, missing, { scale } = {}) {
  const names = [...icons.map((icon) => icon.slug), ...missing].join(" ");
  const lines = [
    prompt(`modprobe -a ${fitCols(names, COLS - 15)}`),
    ...icons.map((icon, i) => ({ gap: i === 0 ? 0.3 : 0.1, ...moduleLine(icon) })),
    ...missing.map((name) => ({ gap: 0.2, segs: [...fail(), ["Loading module "], [fitCols(`${name}.ko`, COLS - TAG_COLS - 15 - 15), C.bright, true], [": not found"]] }))
  ];
  return consoleCard({ lines, width: WIDTH, scale, title: "modprobe", label: `Skills: ${icons.map((icon) => icon.title).join(", ")}` });
}
