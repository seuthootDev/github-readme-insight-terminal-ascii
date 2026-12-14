// Boot theme, streak card: `uptime` plus the status of a streak.service unit.
import { C, consoleCard, ok, prompt } from "./kit.js";
import { formatNumber } from "../win98/kit.js";

const WIDTH = 720;
const DAY = 86400000;
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const utc = (iso) => new Date(`${iso}T00:00:00Z`);
const plural = (n, word) => `${formatNumber(n)} ${word}${n === 1 ? "" : "s"}`;
const dayRange = (r) => (!r ? "-" : r.start === r.end ? r.start : `${r.start} - ${r.end}`);

function ago(days) {
  if (days < 1) return "today";
  if (days < 14) return `${plural(days, "day")} ago`;
  if (days < 60) return `${plural(Math.floor(days / 7), "week")} ago`;
  return `${plural(Math.floor(days / 30), "month")} ago`;
}

export function renderBootStreak({ contributions, streak }, { githubId, scale } = {}) {
  const current = streak.currentStreak ?? 0;
  const longest = streak.longestStreak ?? 0;
  const today = streak.totalRange?.end ?? "";
  const running = current > 0 && streak.currentRange;
  const since = running ? utc(streak.currentRange.start) : null;
  const sinceText = running
    ? ` since ${WEEKDAYS[since.getUTCDay()]} ${streak.currentRange.start}; ${ago(Math.round((utc(today) - since) / DAY))}`
    : "";
  const state = running ? ["active (running)", C.ok] : ["inactive (dead)", C.fail];
  const lines = [
    [...ok(), ["Reached target "], ["streak.target", C.bright, true], [" - Contribution streak."]],
    { segs: [[""]] },
    { gap: 0.3, segs: prompt("uptime") },
    { gap: 0.35, segs: [[" up "], [plural(current, "day"), running ? C.ok : C.dim, true], [",  longest "], [plural(longest, "day"), C.warn, true], [`,  ${formatNumber(streak.totalContributions ?? 0)} contributions`]] },
    { gap: 0.3, segs: prompt("systemctl status streak") },
    [["● ", state[1]], ["streak.service", C.bright, true], [" - Daily contribution streak"]],
    [["     Active: "], [state[0], state[1], true], [sinceText, running ? C.text : C.dim]],
    [[`    Longest: ${plural(longest, "day")} (${dayRange(streak.longestRange)})`]],
    [[`      Today: ${plural(contributions?.[today] ?? 0, "contribution")}`]]
  ];
  return consoleCard({ lines, width: WIDTH, scale, title: `${githubId} - streak.service`, label: `GitHub streak card for ${githubId}` });
}
