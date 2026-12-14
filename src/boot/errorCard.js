// Boot theme, error card: a kernel panic with a fake call trace.
import { C, STAMP_COLS, cols, consoleCard, fitCols, ts, wrapCols } from "./kit.js";

const WIDTH = 720;
const COLS = cols(WIDTH);
const PANIC = "Kernel panic - not syncing: ";
const MAX_MESSAGE_LINES = 4;

export function renderBootError({ user, type, message, scale }) {
  const name = type || "svg";
  const who = user || "unknown";
  const t = 612.004213;
  const row = (i, ...segs) => [ts(t + i * 0.000002), ...segs];
  const room = COLS - STAMP_COLS; // every line starts with the timestamp
  const [first, ...more] = wrapCols(message || "Something went wrong.", room - PANIC.length, room, MAX_MESSAGE_LINES);
  const messageRows = [
    [[PANIC, C.fail, true], [first, C.bright, true]],
    ...more.map((text) => [[text, C.bright, true]])
  ];
  const n = messageRows.length;
  const lines = [
    ...messageRows.map((segs, i) => row(i, ...segs)),
    row(n, [fitCols(`CPU: 0 PID: 1 Comm: ${name}-card Not tainted 6.8.0-${who}`, room)]),
    row(n + 1, ["Call Trace:"]),
    row(n + 2, [" <TASK>"]),
    row(n + 3, [fitCols(`  fetch_${name.replace(/\W+/g, "_")}+0x4f/0x120`, room)]),
    row(n + 4, ["  render_svg+0x1a/0x80"]),
    row(n + 5, [" </TASK>"]),
    row(n + 6, ["---[ end Kernel panic - not syncing: retry later ]---", C.fail])
  ];
  return consoleCard({ lines, width: WIDTH, scale, title: `${user || "github"} - kernel panic`, label: `Error: ${message}`, cursor: false });
}
