// Windows 98 / XP htop card: htop running full-screen in an MS-DOS Prompt (98) or Command Prompt (XP)
// window, in the 16 console colours.
import { HTOP_COLS, drawHtopGrid } from "../htopGrid.js";
import { withSkin } from "./skin.js";
import { ICONS, skinName, sunken, svgDocument, windowFrame } from "./kit.js";

const FONT = "'Lucida Console', 'Courier New', Courier, monospace";
const SIZE = 12;
const CHAR_W = SIZE * 0.6;
const LINE_H = 15;
const PAD = 10;

// The legacy Windows console palette.
const CONSOLE = {
  fg: { fill: "#c0c0c0" },
  label: { fill: "#008080" },
  bracket: { fill: "#ffffff", weight: 700 },
  bar: { fill: "#00c000" },
  mem: { fill: "#00c000" },
  swap: { fill: "#c00000" },
  value: { fill: "#808080" },
  num: { fill: "#ffffff", weight: 700 },
  running: { fill: "#00ff00", weight: 700 },
  zombie: { fill: "#ff00ff", weight: 700 },
  star: { fill: "#ffff00" },
  thead: { fill: "#000000", bg: "#008000" },
  tsort: { fill: "#000000", bg: "#008080", weight: 700 },
  sel: { fill: "#000000", bg: "#008080" },
  cmd: { fill: "#ffffff", weight: 700 },
  arg: { fill: "#808080" },
  fkey: { fill: "#c0c0c0" },
  fname: { fill: "#000000", bg: "#008080" }
};

export function renderWin98Htop(themeName, model, screen, { githubId, scale } = {}) {
  return withSkin(themeName, () => {
    const xp = skinName() === "winxp";
    const title = xp ? `Command Prompt - htop -u ${githubId}` : "MS-DOS Prompt - HTOP";
    // Measure the skin's window chrome so the console area fits the grid exactly.
    const probe = windowFrame(0, 0, 400, 400, "", { controls: ["min", "max", "close"] }).client;
    const chromeW = 400 - probe.w;
    const chromeH = 400 - probe.h;
    const areaW = Math.ceil(HTOP_COLS * CHAR_W + PAD * 2 + 4);
    const areaH = screen.lines.length * LINE_H + PAD * 2 + 4;
    const x = 20, y = 20;
    const w = areaW + chromeW + 4;
    const h = areaH + chromeH + 4;
    const width = w + 40;
    const height = h + 40;

    const win = windowFrame(x, y, w, h, title, { icon: ICONS.computer, controls: ["min", "max", "close"] });
    const { client } = win;
    let body = win.svg;
    const ax = client.x + 2, ay = client.y + 2;
    body += sunken(ax, ay, client.w - 4, client.h - 4, { fill: "#000000" });
    body += drawHtopGrid(screen, {
      x: ax + 2 + PAD,
      y: ay + 2 + PAD + LINE_H * 0.78,
      charW: CHAR_W,
      lineH: LINE_H,
      size: SIZE,
      family: FONT,
      colors: CONSOLE,
      rowClass: () => "w98-in",
      rowStyle: (i) => `animation-delay:${(0.1 + i * 0.04).toFixed(2)}s`
    });

    return svgDocument({
      width,
      height,
      scale,
      title,
      label: `htop card for ${githubId}: ${model.tasks} repositories`,
      body
    });
  });
}
