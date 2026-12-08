// Editor theme, htop card: htop running in the integrated terminal, with the panel maximised.
// Colours are the IDE's terminal ANSI colours.
import { HTOP_COLS, drawHtopGrid } from "../htopGrid.js";
import { MONO, editorWindow, palette, svgDocument, windowEnd } from "./kit.js";

const SIZE = 13;
const CHAR_W = SIZE * 0.6;
const LINE_H = 17;
const ACT_W = 44;
const CHROME_H = 30 + 22; // title bar + status bar
const PANEL_HEADER = 36;

const ANSI = {
  dark: { red: "#f14c4c", green: "#23d18b", cyan: "#29b8db", magenta: "#d670d6", yellow: "#f5f543", black: "#1f1f1f" },
  light: { red: "#cd3131", green: "#00a000", cyan: "#0598bc", magenta: "#bc05bc", yellow: "#949800", black: "#ffffff" }
};

function colors(p, bg) {
  const a = ANSI[p.name] ?? ANSI.dark;
  return {
    fg: { fill: p.fg },
    label: { fill: a.cyan },
    bracket: { fill: p.fg, weight: 700 },
    bar: { fill: a.green },
    mem: { fill: a.green },
    swap: { fill: a.red },
    value: { fill: p.dim },
    num: { fill: p.fg, weight: 700 },
    running: { fill: a.green, weight: 700 },
    zombie: { fill: a.magenta, weight: 700 },
    star: { fill: a.yellow },
    thead: { fill: bg, bg: a.green },
    tsort: { fill: bg, bg: a.cyan, weight: 700 },
    sel: { fill: bg, bg: a.cyan },
    cmd: { fill: p.fg, weight: 700 },
    arg: { fill: p.dim },
    fkey: { fill: p.fg },
    fname: { fill: bg, bg: a.cyan }
  };
}

export function renderEditorHtop(model, screen, { githubId, scale, scheme, ide } = {}) {
  const p = palette(scheme, ide);
  const x = 20, y = 20;
  const gridW = HTOP_COLS * CHAR_W;
  const w = Math.ceil(ACT_W + 16 + gridW + 16);
  const panel = PANEL_HEADER + 14 + screen.lines.length * LINE_H + 6;
  const h = CHROME_H + panel;
  const width = w + 40;
  const height = h + 40;

  const win = editorWindow(p, {
    x, y, w, h,
    title: `htop — ${githubId}`,
    active: "explorer",
    panel: h - CHROME_H,
    panelTabs: ["PROBLEMS", "OUTPUT", "DEBUG CONSOLE", "TERMINAL"],
    run: "htop",
    status: {
      left: [{ text: "⎇ main" }],
      right: [{ text: `${model.tasks} tasks, ${model.running} running` }, { text: "htop" }]
    }
  });
  const area = win.regions.panel;
  const bg = p.ide === "intellij" ? p.side : p.bg;
  let body = win.svg;
  body += drawHtopGrid(screen, {
    x: area.x + 16,
    y: area.y + 14 + LINE_H * 0.5,
    charW: CHAR_W,
    lineH: LINE_H,
    size: SIZE,
    family: MONO,
    colors: colors(p, bg),
    rowClass: () => "ed-in",
    rowStyle: (i) => `animation-delay:${(0.05 + i * 0.04).toFixed(2)}s`
  });
  body += windowEnd;

  return svgDocument({
    width,
    height,
    scale,
    title: `htop — ${githubId}`,
    label: `htop card for ${githubId}: ${model.tasks} repositories`,
    body
  });
}
