// Boot theme, neofetch card: a login prompt, the motd and a fresh shell prompt with a blinking cursor.
import { C, CW, MONTHS, PADX, consoleCard, fitCols, pad2 } from "./kit.js";
import { columnWidth } from "../constants.js";
import { formatNumber } from "../win98/kit.js";

const WIDTH = 720;
const COLS = Math.floor((WIDTH - 2 * PADX) / CW);
const LABEL = "  * Repositories:  "; // the widest label, so every value starts in the same column
const VALUE_COLS = COLS - LABEL.length;
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const LANGUAGE_COLORS = [C.blue, C.warn, C.ok, C.magenta, C.cyan];

const blank = [[""]];
const row = (label, ...value) => [[`  * ${`${label}:`.padEnd(LABEL.length - 4)}`], ...value];
const stamp = (d) => `${DAYS[d.getUTCDay()]} ${MONTHS[d.getUTCMonth()]} ${pad2(d.getUTCDate())} ${[d.getUTCHours(), d.getUTCMinutes(), d.getUTCSeconds()].map(pad2).join(":")} ${d.getUTCFullYear()}`;

// Language names, each cut to what the line still has left; colour per language only with color=1.
function languageSegs(languages, color) {
  if (languages.length === 0) return [["none", C.dim]];
  const segs = [];
  let left = VALUE_COLS;
  languages.forEach((language, i) => {
    const sep = i > 0 ? 2 : 0;
    if (left - sep < 2) return;
    const name = fitCols(language, left - sep);
    if (sep) segs.push([", "]);
    segs.push([name, color ? LANGUAGE_COLORS[i % LANGUAGE_COLORS.length] : C.bright]);
    left -= sep + columnWidth(name);
  });
  return segs;
}

export function renderBootNeofetch(fields, { githubId, scale, color = false } = {}) {
  const user = fields.login || githubId;
  const loginName = fitCols(user, Math.floor((COLS - 8) / 2));
  const shortName = fitCols(user, COLS - 34);
  const lines = [
    [[`${loginName} login: `], [loginName, C.bright]],
    [["Password: "]],
    [[`Last login: ${stamp(new Date())} from github.com`, C.dim]],
    blank,
    { gap: 0.25, segs: [["Welcome to "], [`${shortName} GNU/Linux 6.8`, C.bright, true], [" (GitHub)"]] },
    blank,
    row("Name", [fitCols(fields.name || user, VALUE_COLS), C.bright]),
    row("Repositories", [formatNumber(fields.publicRepos ?? 0), C.bright], [" public"]),
    row("Followers", [formatNumber(fields.followers ?? 0), C.bright]),
    row("Stars", [formatNumber(fields.totalStars ?? 0), C.bright]),
    row("Contributions", [formatNumber(fields.contributionsYear ?? 0), C.bright], [" in the last year"]),
    row("Languages", ...languageSegs(fields.languages ?? [], color)),
    ...(fields.partial ? [blank, [["  some fields limited by API", C.warn]]] : []),
    blank,
    { gap: 0.2, segs: [[fitCols(user, COLS - 17), C.ok, true], ["@github", C.ok, true], [":"], ["~", C.blue, true], ["$ "]] }
  ];
  return consoleCard({ lines, width: WIDTH, scale, title: `${user} - login`, label: `GitHub neofetch card for ${user}`, cursor: true });
}
