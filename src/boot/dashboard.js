// Boot theme, dashboard: the whole profile as one boot log, from the kernel banner to the login prompt.
// The dashboard model carries no commits or PRs, so the git-log / pr-issue services are not part of it.
import { C, CW, FS, LH, PADX, consoleCard, esc, fitCols, num, ok, textLine, ts } from "./kit.js";
import { addDays, toIsoDate } from "../constants.js";
import { formatNumber } from "../win98/kit.js";

const WIDTH = 760;
const COLS = Math.floor((WIDTH - 2 * PADX) / CW);
const STAMP_COLS = 15;
const WEEKS = 26;
const BAR_W = 5;
const BAR_STEP = 7;
const BAR_MIN = 2;
const BAR_MAX = 14;
const LANG_SHOWN = 3;
const LANG_COLS = 14;
const CONTRIB_LABEL = "contrib: ";
const BAR_X = PADX + (STAMP_COLS + CONTRIB_LABEL.length) * CW;
const na = (n) => (n === null || n === undefined ? "n/a" : formatNumber(n));

// Contributions summed per week for the 26 weeks ending on the last day the calendar knows.
function weeklyTotals(contributions) {
  const last = Object.keys(contributions ?? {}).sort().at(-1);
  const end = last ? new Date(`${last}T00:00:00Z`) : null;
  return Array.from({ length: WEEKS }, (_, w) => {
    if (!end) return 0;
    let sum = 0;
    for (let d = 0; d < 7; d += 1) sum += contributions[toIsoDate(addDays(end, -((WEEKS - 1 - w) * 7 + (6 - d))))] ?? 0;
    return sum;
  });
}

// "contrib: " then one rect per week (2px for a quiet week up to 14px for the busiest), then the year total.
function contribLine(contributions, total) {
  const weeks = weeklyTotals(contributions);
  const k = (BAR_MAX - BAR_MIN) / Math.max(1, ...weeks);
  return {
    draw(y, delay) {
      let svg = textLine([ts(0.211002), [CONTRIB_LABEL]], y, delay);
      weeks.forEach((count, i) => {
        const h = BAR_MIN + count * k;
        svg += `<rect class="bt-in" style="animation-delay:${num(delay + i * 0.02)}s" x="${num(BAR_X + i * BAR_STEP)}" y="${num(y + 16 - h)}" width="${BAR_W}" height="${num(h)}" fill="#26a641"/>\n`;
      });
      const tail = fitCols(`${formatNumber(total ?? 0)} in 365 days`, COLS - STAMP_COLS - CONTRIB_LABEL.length - Math.ceil(WEEKS * BAR_STEP / CW) - 2);
      svg += `<text x="${num(BAR_X + WEEKS * BAR_STEP + 8)}" y="${y + FS}" class="bt-in" style="animation-delay:${num(delay + WEEKS * 0.02)}s" fill="${C.text}">${esc(tail)}</text>\n`;
      return svg;
    },
    h: LH
  };
}

export function renderBootDashboard(data, { githubId, scale, languageColors = {} } = {}) {
  const user = data.login || githubId;
  const streak = data.streak ?? { current: 0, longest: 0 };
  const langs = (Array.isArray(data.languages) ? data.languages : []).slice(0, LANG_SHOWN);
  const cpu = langs.length > 0
    ? langs.flatMap(({ name, pct }, i) => [
      [`${i > 0 ? "  " : ""}`],
      [fitCols(name, LANG_COLS), name === "Other" ? C.dim : (languageColors[name] ?? C.text), true],
      [` ${pct}%`]
    ])
    : [["no language data", C.dim]];
  const kernel = fitCols(`Linux version 6.8.0-${user} (root@github) #${Number(data.contributionsYear ?? 0)} SMP PREEMPT_DYNAMIC`, COLS - STAMP_COLS);
  const target = streak.current > 0
    ? [[" - "], [`${streak.current}-day contribution streak.`]]
    : [[" - "], ["no active contribution streak.", C.dim]];

  const lines = [
    [ts(0), [kernel]],
    [ts(0.000012), [fitCols(`Command line: user=${user} theme=boot quiet splash`, COLS - STAMP_COLS)]],
    [ts(0.104221), ["CPU0: "], ...cpu],
    [ts(0.10489), ["Memory: "], [na(data.publicRepos), C.bright, true], [" repos, "], [na(data.stars), C.bright, true], [" stars, "], [na(data.prs), C.bright, true], [" PRs available"]],
    contribLine(data.contributions, data.contributionsYear),
    { gap: 0.25, segs: [...ok(), ["Reached target "], ["streak.target", C.bright, true], ...target] },
    { segs: [[""]] },
    { gap: 0.2, segs: [[fitCols(user, COLS - 19)], [" GNU/Linux 6.8 tty1"]] },
    { gap: 0.15, segs: [[fitCols(user, COLS - 8)], [" login: "]] }
  ];
  return consoleCard({ lines, width: WIDTH, scale, title: `${user} - boot`, label: `GitHub dashboard card for ${user}`, cursor: true });
}
