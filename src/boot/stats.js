// Boot theme, stats card: `dmesg` hardware detection, one kernel line per number.
import { C, consoleCard, fitCols, CW, PADX, ok, ts } from "./kit.js";
import { formatNumber } from "../win98/kit.js";

const WIDTH = 720;
const COLS = Math.floor((WIDTH - 2 * PADX) / CW);

export function renderBootStats(data, { githubId, scale } = {}) {
  const user = data.login || githubId;
  const t = 0.102344;
  const row = (i, label, value, rest = "") => [ts(t + i * 0.000017), [`${label}: `], [formatNumber(value ?? 0), C.bright, true], [rest]];
  const lines = [
    [ts(0), [fitCols(`DMI: GitHub ${user}/Profile, ${data.name || user}`, COLS - 15)]],
    row(1, "stars", data.totalStars, " detected"),
    row(2, "forks", data.totalForks),
    row(3, "pull requests", data.totalPRs, " opened"),
    row(4, "issues", data.totalIssues, " opened"),
    row(5, "oss contributions", data.ossContribs, " to other repos"),
    row(6, "contributions", data.contributionsYear, " in the last 365 days"),
    ...(data.partial ? [[ts(t + 0.000120), ["some GitHub data was unavailable", C.warn]]] : []),
    { gap: 0.25, segs: [...ok(), ["Mounted "], [fitCols(`/home/${user}`, COLS - 20), C.bright, true], ["."]] }
  ];
  return consoleCard({ lines, width: WIDTH, scale, title: `${user} - dmesg`, label: `GitHub stats card for ${user}` });
}
