// Boot theme, repo card: `systemctl status <repo>` with a weekly commit-activity strip.
import { columnWidth } from "../constants.js";
import { C, CW, FS, LH, PADX, consoleCard, esc, fitCols, prompt } from "./kit.js";
import { formatNumber } from "../win98/kit.js";

const WIDTH = 720;
const COLS = Math.floor((WIDTH - 2 * PADX) / CW);
const LABEL_COLS = 13; // "     Loaded: "
const VALUE_COLS = COLS - LABEL_COLS;
const BAR_X = PADX + LABEL_COLS * CW;
const BAR_W = 4;
const BAR_STEP = 6;
const BAR_MIN = 2;
const BAR_MAX = 14;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const LANG_COLS = 14, LICENSE_COLS = 12, BRANCH_COLS = 12;

const num = (n) => Number(n.toFixed(2));
const label = (name) => [`${name.padStart(LABEL_COLS - 2)}: `];
const isoDay = (iso) => new Date(iso).toISOString().slice(0, 10);
const pad2 = (n) => String(n).padStart(2, "0");
const syslogStamp = (iso) => {
  const d = new Date(iso);
  return `${MONTHS[d.getUTCMonth()]} ${pad2(d.getUTCDate())} ${pad2(d.getUTCHours())}:${pad2(d.getUTCMinutes())}`;
};
const used = (segs) => segs.reduce((n, [text]) => n + columnWidth(text), 0);

// 52 weekly commit counts as 4px bars, 2px for an empty week up to 14px for the busiest.
function activityLine(activity) {
  const weeks = activity.slice(-52).map((n) => Math.max(0, Number(n) || 0));
  const k = (BAR_MAX - BAR_MIN) / Math.max(1, ...weeks);
  return {
    draw(y, delay) {
      const at = `style="animation-delay:${num(delay)}s"`;
      let svg = `<text x="${PADX}" y="${y + FS}" class="bt-in" ${at} fill="${C.text}" xml:space="preserve">${esc(label("Activity")[0])}</text>\n`;
      weeks.forEach((count, i) => {
        const h = BAR_MIN + count * k;
        svg += `<rect class="bt-in" style="animation-delay:${num(delay + i * 0.01)}s" x="${num(BAR_X + i * BAR_STEP)}" y="${num(y + 15 - h)}" width="${BAR_W}" height="${num(h)}" fill="#26a641"/>\n`;
      });
      svg += `<text x="${num(BAR_X + weeks.length * BAR_STEP + 8)}" y="${y + FS}" class="bt-in" style="animation-delay:${num(delay + weeks.length * 0.01)}s" fill="${C.dim}">${weeks.length} weeks</text>\n`;
      return svg;
    },
    h: LH
  };
}

export function renderBootRepo(data, { scale } = {}) {
  const fullName = data.fullName || data.name || "repository";
  const name = data.name || fullName.split("/").pop();
  const unit = fitCols(name, 30);
  const archived = Boolean(data.archived);
  const state = archived ? ["inactive (dead)", C.fail] : ["active (running)", C.ok];
  const description = data.description
    ? [fitCols(data.description, COLS - 2 - columnWidth(unit) - 8 - 3)]
    : ["No description provided.", C.dim];
  const visibility = data.isPrivate ? ["private", C.warn] : ["public", C.ok];
  const lines = [
    prompt(`systemctl status ${fitCols(name, COLS - 22)}`),
    { gap: 0.3, segs: [["● ", state[1]], [`${unit}.service`, C.bright, true], [" - "], description] },
    [label("Loaded"), ["loaded ("], [`github.com/${fitCols(fullName, VALUE_COLS - 19 - 2 - visibility[0].length - 1)}`], ["; "], visibility, [")"]],
    [label("Active"), [state[0], state[1], true], ...(data.createdAt ? [[` since ${isoDay(data.createdAt)}${data.created ? `; ${data.created}` : ""}`]] : [])]
  ];

  const head = [
    label("Language"), [fitCols(data.language || "none", LANG_COLS), data.language ? (data.languageColor || C.warn) : C.dim],
    ["   License: "], [fitCols(data.license || "none", LICENSE_COLS), data.license ? C.text : C.dim],
    ["   Branch: "], [fitCols(data.branch || "main", BRANCH_COLS)],
    ["   Release: "]
  ];
  const tag = data.release ? data.release.split(" ")[0] : "";
  head.push([fitCols(tag || "none", COLS - used(head)), tag ? C.text : C.dim]);
  lines.push(head);
  lines.push([
    label("Stars"), [formatNumber(data.stars), C.bright, true],
    [`   Forks: ${formatNumber(data.forks)}   Watchers: ${formatNumber(data.watchers)}   Open issues: ${formatNumber(data.openIssues)}`]
  ]);
  const topics = (Array.isArray(data.topics) ? data.topics : []).join(", ");
  lines.push([label("Topics"), topics ? [fitCols(topics, VALUE_COLS)] : ["none", C.dim]]);
  lines.push(Array.isArray(data.activity) && data.activity.length > 0
    ? activityLine(data.activity)
    : [label("Activity"), ["still being computed by GitHub", C.dim]]);

  const stamp = data.pushedAt ? `${syslogStamp(data.pushedAt)} github systemd[1]: ` : "";
  const journal = data.release
    ? `Latest release ${data.release}`
    : (data.pushed ? `Last push ${data.pushed}` : "No pushes yet");
  lines.push({ gap: 0.2, segs: [[stamp, C.dim], [fitCols(journal, COLS - stamp.length)]] });

  return consoleCard({ lines, width: WIDTH, scale, title: `${fullName} - ${unit}.service`, label: `GitHub repository card for ${fullName}` });
}
