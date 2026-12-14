// Boot theme, error card: a kernel panic with a fake call trace.
import { C, consoleCard, fitCols, CW, PADX, ts } from "./kit.js";

const WIDTH = 720;
const COLS = Math.floor((WIDTH - 2 * PADX) / CW);
const PANIC = "Kernel panic - not syncing: ";

export function renderBootError({ user, type, message, scale }) {
  const name = type || "svg";
  const t = 612.004213;
  const row = (i, ...segs) => [ts(t + i * 0.000002), ...segs];
  const room = COLS - 15 - PANIC.length; // timestamp and label come first
  const lines = [
    row(0, [PANIC, C.fail, true], [fitCols(message || "Something went wrong.", room), C.bright, true]),
    row(1, [`CPU: 0 PID: 1 Comm: ${name}-card Not tainted 6.8.0-${user || "unknown"}`]),
    row(2, ["Call Trace:"]),
    row(3, [" <TASK>"]),
    row(4, [`  fetch_${name.replace(/\W+/g, "_")}+0x4f/0x120`]),
    row(5, ["  render_svg+0x1a/0x80"]),
    row(6, [" </TASK>"]),
    row(7, ["---[ end Kernel panic - not syncing: retry later ]---", C.fail])
  ];
  return consoleCard({ lines, width: WIDTH, scale, title: `${user || "github"} - kernel panic`, label: `Error: ${message}`, cursor: false });
}
