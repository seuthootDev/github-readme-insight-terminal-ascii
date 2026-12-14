// htop card: a user's repositories as the process list of `htop`.
//
// The data mapping (documented in the README) is a pure function of the user profile, the owned
// repositories and the recent public events, so it can be tested without GitHub:
//   PID      creation order of the owned repos (the oldest repo is PID 1, like init)
//   USER     repository owner
//   PRI / NI fixed 20 / 0 (decoration); archived repos are "niced" to 19
//   VIRT     repository size on disk (KiB, htop units)
//   RES      stars        SHR  forks
//   S        R = pushed in the last 7 days, S = sleeping, Z = archived
//   CPU%     share of the user's recent public events (last 100) that happened in the repo
//   MEM%     share of the user's stars
//   TIME+    time since the repository was created
//   Command  repository name and primary language
// Forks are left out of the table and counted as threads ("thr") in the Tasks meter.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { THEMES, isBoot, isEditor, isWin98 } from "./themes.js";
import { REDUCED_MOTION_CSS, normalizeExcludedRepos } from "./constants.js";
import { HTOP_COLS, drawHtopGrid, escapeXml } from "./htopGrid.js";
import { renderWin98Htop } from "./win98/htop.js";
import { renderEditorHtop } from "./editor/htop.js";
import { renderBootHtop } from "./boot/htop.js";

const GITHUB_API_BASE = "https://api.github.com";
const POWERSHELL_ICON_PATH = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "resources", "PowerShell_icon.svg");

function loadPowershellIconDataUri() {
  try {
    return `data:image/svg+xml;base64,${Buffer.from(fs.readFileSync(POWERSHELL_ICON_PATH, "utf8"), "utf8").toString("base64")}`;
  } catch {
    return null;
  }
}

const POWERSHELL_ICON_DATA_URI = loadPowershellIconDataUri();
const DEFAULT_LINES = 8;
const MIN_LINES = 3;
const MAX_LINES = 15;
const MAX_LANGUAGE_METERS = 4;
const RUNNING_DAYS = 7;
const DAY_MS = 24 * 60 * 60 * 1000;

const HALF = 49;
const COMMAND_CHARS = 32;

export function resolveLineCount(input) {
  const parsed = Number.parseInt(String(input ?? ""), 10);
  if (Number.isNaN(parsed)) return DEFAULT_LINES;
  return Math.min(MAX_LINES, Math.max(MIN_LINES, parsed));
}

function resolveOutputScale(input) {
  const parsed = Number.parseFloat(String(input ?? "1"));
  if (!Number.isFinite(parsed)) return 1;
  return Math.min(3, Math.max(0.05, parsed));
}

// ---- GitHub data.

async function fetchJson(url) {
  const githubToken = process.env.GITHUB_TOKEN || process.env.GH_TOKEN;
  const headers = {
    Accept: "application/vnd.github+json",
    "User-Agent": "github-readme-insight-terminal-ascii"
  };
  if (githubToken) headers.Authorization = `Bearer ${githubToken}`;

  const response = await fetch(url, { headers });
  if (!response.ok) {
    if (response.status === 403 || response.status === 429) {
      const remaining = response.headers.get("x-ratelimit-remaining");
      const resetEpoch = response.headers.get("x-ratelimit-reset");
      const resetHint = resetEpoch
        ? ` (reset at ${new Date(Number.parseInt(resetEpoch, 10) * 1000).toISOString()})`
        : "";
      if (!githubToken && remaining === "0") {
        throw new Error(`GitHub API rate limit exceeded. Set GITHUB_TOKEN or GH_TOKEN to increase limit${resetHint}.`);
      }
      throw new Error(`GitHub API access forbidden (HTTP ${response.status})${resetHint}.`);
    }
    if (response.status === 404) throw new Error("GitHub user not found.");
    throw new Error(`Failed to fetch GitHub API: HTTP ${response.status}`);
  }
  return response.json();
}

// Same requests as the stats / dashboard cards, so a warm cache or a token covers both.
async function fetchAllRepos(username) {
  const repos = [];
  for (let page = 1; page <= 10; page += 1) {
    const chunk = await fetchJson(`${GITHUB_API_BASE}/users/${encodeURIComponent(username)}/repos?type=owner&per_page=100&page=${page}`);
    if (!Array.isArray(chunk) || chunk.length === 0) break;
    repos.push(...chunk);
    if (chunk.length < 100) break;
  }
  return repos;
}

export async function fetchHtopData(username) {
  const user = encodeURIComponent(username);
  const profile = await fetchJson(`${GITHUB_API_BASE}/users/${user}`);
  const [repos, events] = await Promise.all([
    fetchAllRepos(username),
    // Activity is optional: without it every repo idles at 0.0% CPU instead of failing the card.
    fetchJson(`${GITHUB_API_BASE}/users/${user}/events/public?per_page=100`).catch(() => [])
  ]);
  return { profile, repos, events: Array.isArray(events) ? events : [] };
}

// ---- Data mapping (pure).

const time = (iso) => {
  const t = Date.parse(iso ?? "");
  return Number.isNaN(t) ? null : t;
};

export function buildHtopModel({ profile = {}, repos = [], events = [] }, { lines = DEFAULT_LINES, excludeRepos, now = Date.now() } = {}) {
  const excluded = normalizeExcludedRepos(excludeRepos);
  const login = String(profile.login ?? "");
  const rowCount = resolveLineCount(lines);
  const isExcluded = (name) => excluded.has(String(name ?? "").replace(/^.*\//, "").toLowerCase());

  // PIDs follow creation order over every owned repo, so they don't shift when exclude= changes.
  const byAge = [...repos].sort((a, b) => (time(a.created_at) ?? 0) - (time(b.created_at) ?? 0) || String(a.name).localeCompare(String(b.name)));
  const pidOf = new Map(byAge.map((repo, i) => [repo, i + 1]));

  const kept = repos.filter((repo) => !isExcluded(repo.name));
  const own = kept.filter((repo) => !repo.fork);
  const forks = kept.filter((repo) => repo.fork);

  const recentEvents = events.filter((event) => !isExcluded(event?.repo?.name) && time(event?.created_at) !== null);
  const eventsByRepo = new Map();
  for (const event of recentEvents) {
    const key = String(event.repo?.name ?? "").toLowerCase();
    eventsByRepo.set(key, (eventsByRepo.get(key) ?? 0) + 1);
  }
  const totalEvents = recentEvents.length;
  const totalStars = own.reduce((sum, repo) => sum + Number(repo.stargazers_count ?? 0), 0);

  const processes = own.map((repo) => {
    const fullName = String(repo.full_name ?? `${repo.owner?.login ?? login}/${repo.name}`);
    const activity = eventsByRepo.get(fullName.toLowerCase()) ?? 0;
    const pushed = time(repo.pushed_at);
    const created = time(repo.created_at);
    const state = repo.archived ? "Z" : pushed !== null && now - pushed <= RUNNING_DAYS * DAY_MS ? "R" : "S";
    const stars = Number(repo.stargazers_count ?? 0);
    return {
      pid: pidOf.get(repo),
      user: String(repo.owner?.login ?? login),
      pri: 20,
      ni: repo.archived ? 19 : 0,
      virt: Number(repo.size ?? 0),
      res: stars,
      shr: Number(repo.forks_count ?? 0),
      state,
      events: activity,
      cpu: totalEvents > 0 ? (activity / totalEvents) * 100 : 0,
      mem: totalStars > 0 ? (stars / totalStars) * 100 : 0,
      uptimeMs: created !== null ? Math.max(0, now - created) : 0,
      pushedAt: pushed ?? 0,
      description: repo.description ? String(repo.description) : "",
      name: String(repo.name),
      language: repo.language ? String(repo.language) : ""
    };
  });
  processes.sort((a, b) => b.cpu - a.cpu || b.pushedAt - a.pushedAt || a.name.localeCompare(b.name));
  const rows = processes.slice(0, rowCount);

  // "CPU" meters: the language mix of the user's own repos (share of repos per primary language).
  const languageCounts = new Map();
  for (const repo of own) {
    if (repo.language) languageCounts.set(repo.language, (languageCounts.get(repo.language) ?? 0) + 1);
  }
  const withLanguage = [...languageCounts.values()].reduce((a, b) => a + b, 0);
  const languages = [...languageCounts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, MAX_LANGUAGE_METERS)
    .map(([name, count]) => ({ name, repos: count, percent: withLanguage > 0 ? (count / withLanguage) * 100 : 0 }));

  // Mem: disk size of the repos on screen out of all own repos. Swp: forks' share of everything.
  const ownSize = own.reduce((sum, repo) => sum + Number(repo.size ?? 0), 0);
  const forkSize = forks.reduce((sum, repo) => sum + Number(repo.size ?? 0), 0);
  const shownSize = rows.reduce((sum, row) => sum + row.virt, 0);

  // Load average: public events per day over the last 1, 7 and 30 days.
  const load = [1, 7, 30].map((days) => recentEvents.filter((event) => now - time(event.created_at) <= days * DAY_MS).length / days);

  const created = time(profile.created_at);
  return {
    login,
    languages,
    mem: { used: shownSize, total: ownSize },
    swap: { used: forkSize, total: ownSize + forkSize },
    tasks: own.length,
    threads: forks.length,
    running: processes.filter((p) => p.state === "R").length,
    load,
    uptimeMs: created !== null ? Math.max(0, now - created) : 0,
    stars: totalStars,
    events: totalEvents,
    rows,
    rowCount,
    now
  };
}

// ---- htop formatting (pure).

// KiB values the way htop prints memory columns: plain up to 99999, then M / G.
export function formatKib(kib) {
  const n = Math.max(0, Math.round(Number(kib) || 0));
  if (n < 100000) return String(n);
  if (n < 1024 * 1000) return `${Math.round(n / 1024)}M`;
  return `${(n / 1048576).toFixed(n < 1048576 * 100 ? 1 : 0)}G`;
}

// Meter totals ("1.21G/15.5G" in htop): always with a unit.
function formatMeterKib(kib) {
  const n = Math.max(0, Number(kib) || 0);
  if (n < 1024) return `${Math.round(n)}K`;
  if (n < 1048576) return `${(n / 1024).toFixed(n < 10240 ? 2 : 1)}M`;
  return `${(n / 1048576).toFixed(2)}G`;
}

function formatCount(value) {
  const n = Math.max(0, Number(value) || 0);
  if (n < 100000) return String(n);
  if (n < 10000000) return `${Math.round(n / 1000)}k`;
  return `${Math.round(n / 1000000)}M`;
}

// TIME+ column: age as days and hours ("245d07h").
export function formatAge(ms) {
  const hours = Math.floor(Math.max(0, ms) / 3600000);
  return `${Math.floor(hours / 24)}d${String(hours % 24).padStart(2, "0")}h`;
}

export function formatUptime(ms) {
  const totalSeconds = Math.floor(Math.max(0, ms) / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hh = String(Math.floor((totalSeconds % 86400) / 3600)).padStart(2, "0");
  const mm = String(Math.floor((totalSeconds % 3600) / 60)).padStart(2, "0");
  const ss = String(totalSeconds % 60).padStart(2, "0");
  return `${days > 0 ? `${days} day${days === 1 ? "" : "s"}, ` : ""}${hh}:${mm}:${ss}`;
}

function cut(text, width) {
  const chars = [...String(text)];
  return chars.length <= width ? chars.join("").padEnd(width) : `${chars.slice(0, width - 1).join("")}…`;
}

// A meter: label[|||||||      value]. The value is written over the end of the bar like htop does.
function meter(label, labelW, fraction, value, barRole) {
  const inner = HALF - labelW - 2;
  const filled = Math.round(Math.min(1, Math.max(0, fraction)) * inner);
  const valueAt = inner - value.length;
  const segs = [{ text: label.padStart(labelW), role: "label" }, { text: "[", role: "bracket" }];
  const bar = "|".repeat(Math.min(filled, valueAt));
  if (bar) segs.push({ text: bar, role: barRole });
  if (valueAt - bar.length > 0) segs.push({ text: " ".repeat(valueAt - bar.length), role: "fg" });
  segs.push({ text: value, role: "value" }, { text: "]", role: "bracket" });
  return segs;
}

const F_KEYS = [["F1", "Help"], ["F2", "Setup"], ["F3", "Search"], ["F4", "Filter"], ["F5", "Tree"], ["F6", "SortBy"], ["F7", "Nice -"], ["F8", "Nice +"], ["F9", "Kill"], ["F10", "Quit"]];

const segLength = (segs) => segs.reduce((n, s) => n + [...s.text].length, 0);

function padLine(segs, width = HTOP_COLS, role = "fg") {
  const len = segLength(segs);
  return len < width ? [...segs, { text: " ".repeat(width - len), role }] : segs;
}

// The whole htop screen as lines of { text, role } segments, HTOP_COLS characters wide.
// Each theme maps the roles to its own colours.
export function buildHtopScreen(model) {
  const lines = [];

  const labelW = Math.min(10, Math.max(3, ...model.languages.map((l) => l.name.length)));
  const left = model.languages.length > 0
    ? model.languages.map((l) => meter(l.name.slice(0, labelW), labelW, l.percent / 100, `${l.percent.toFixed(1)}%`, "bar"))
    : [meter("CPU", labelW, 0, "0.0%", "bar")];
  const memFrac = model.mem.total > 0 ? model.mem.used / model.mem.total : 0;
  const swpFrac = model.swap.total > 0 ? model.swap.used / model.swap.total : 0;
  left.push(meter("Mem", labelW, memFrac, `${formatMeterKib(model.mem.used)}/${formatMeterKib(model.mem.total)}`, "mem"));
  left.push(meter("Swp", labelW, swpFrac, `${formatMeterKib(model.swap.used)}/${formatMeterKib(model.swap.total)}`, "swap"));

  const right = [
    [{ text: "Tasks: ", role: "label" }, { text: String(model.tasks), role: "num" }, { text: ", ", role: "label" }, { text: String(model.threads), role: "num" }, { text: " thr; ", role: "label" }, { text: String(model.running), role: "running" }, { text: " running", role: "label" }],
    [{ text: "Load average: ", role: "label" }, { text: model.load[0].toFixed(2), role: "num" }, { text: ` ${model.load[1].toFixed(2)}`, role: "fg" }, { text: ` ${model.load[2].toFixed(2)}`, role: "value" }],
    [{ text: "Uptime: ", role: "label" }, { text: formatUptime(model.uptimeMs), role: "num" }],
    [{ text: "Stars: ", role: "label" }, { text: String(model.stars), role: "num" }, { text: " ★", role: "star" }]
  ];

  const headerRows = Math.max(left.length, right.length);
  for (let i = 0; i < headerRows; i += 1) {
    const l = left[i] ? padLine(left[i], HALF) : [{ text: " ".repeat(HALF), role: "fg" }];
    lines.push(padLine([...l, { text: "  ", role: "fg" }, ...(right[i] ?? [])]));
  }
  lines.push(padLine([]));

  const head = [
    { text: "    PID USER      PRI  NI  VIRT   RES   SHR S ", role: "thead" },
    { text: " CPU%", role: "tsort" },
    { text: " MEM%    TIME+  Command", role: "thead" }
  ];
  lines.push(padLine(head, HTOP_COLS, "thead"));

  model.rows.forEach((row, i) => {
    const selected = i === 0;
    const r = (role) => (selected ? "sel" : role);
    const cols = [
      String(row.pid).padStart(7),
      cut(row.user, 9),
      String(row.pri).padStart(3),
      String(row.ni).padStart(3),
      formatKib(row.virt).padStart(5),
      formatCount(row.res).padStart(5),
      formatCount(row.shr).padStart(5)
    ].join(" ");
    const command = row.language ? `${row.name} ${row.language}` : row.name;
    const commandText = cut(command, COMMAND_CHARS);
    const nameLen = Math.min([...row.name].length, [...commandText.trimEnd()].length);
    const segs = [
      { text: `${cols} `, role: r("fg") },
      { text: row.state, role: r(row.state === "R" ? "running" : row.state === "Z" ? "zombie" : "fg") },
      { text: ` ${row.cpu.toFixed(1).padStart(5)} ${row.mem.toFixed(1).padStart(4)} ${formatAge(row.uptimeMs).padStart(8)}  `, role: r("fg") },
      { text: [...commandText].slice(0, nameLen).join(""), role: r("cmd") },
      { text: [...commandText].slice(nameLen).join(""), role: r("arg") }
    ];
    lines.push(padLine(segs, HTOP_COLS, r("fg")));
  });
  if (model.rows.length === 0) {
    lines.push(padLine([{ text: "  (no repositories to show)", role: "value" }]));
  }

  const keys = [];
  for (const [key, name] of F_KEYS) {
    keys.push({ text: key, role: "fkey" }, { text: name.padEnd(6), role: "fname" });
  }
  lines.push(padLine(keys, HTOP_COLS, "fname"));
  return { lines, headerRows };
}

// ---- Terminal themes (mac / windows / ubuntu).

function terminalColors(theme) {
  const p = theme.palette;
  return {
    fg: { fill: p.fg },
    label: { fill: p.cyan },
    bracket: { fill: p.fg, weight: 700 },
    bar: { fill: p.green },
    mem: { fill: p.green },
    swap: { fill: p.red },
    value: { fill: p.mute },
    num: { fill: p.fg, weight: 700 },
    running: { fill: p.green, weight: 700 },
    zombie: { fill: p.purple, weight: 700 },
    star: { fill: p.yellow },
    thead: { fill: theme.bodyBg, bg: p.green },
    tsort: { fill: theme.bodyBg, bg: p.cyan, weight: 700 },
    sel: { fill: theme.bodyBg, bg: p.cyan },
    cmd: { fill: p.fg, weight: 700 },
    arg: { fill: p.mute },
    fkey: { fill: p.fg },
    fname: { fill: theme.bodyBg, bg: p.cyan }
  };
}

function promptParts(themeName, githubId) {
  const p = THEMES[themeName].palette;
  if (themeName === "windows") {
    return [{ text: "PS ", fill: p.purple }, { text: `C:\\Users\\${githubId}`, fill: p.yellow }, { text: "> ", fill: p.fg }];
  }
  if (themeName === "ubuntu") {
    return [{ text: `${githubId}@ubuntu`, fill: p.green }, { text: ":~", fill: p.blue }, { text: "$ ", fill: p.fg }];
  }
  return [{ text: `${githubId}@MacBook`, fill: p.green }, { text: " ~ ", fill: p.blue }, { text: "% ", fill: p.fg }];
}

function renderTerminalHtop(themeName, model, screen, { githubId, scale }) {
  const theme = THEMES[themeName];
  const size = 13;
  const charW = size * 0.6;
  const lineH = 17;
  const padX = 24;
  const termX = 20, termY = 20, headerH = 40;
  const gridW = HTOP_COLS * charW;
  const width = Math.round(termX * 2 + padX * 2 + gridW);
  const termW = width - termX * 2;
  const promptY = termY + headerH + 28;
  const gridY = promptY + 30;
  const height = Math.round(gridY + (screen.lines.length - 1) * lineH + 22 + termY);
  const termH = height - termY * 2;
  const outputScale = resolveOutputScale(scale);
  const font = "Consolas, Menlo, monospace";

  const prompt = promptParts(themeName, githubId);
  const promptW = prompt.reduce((n, part) => n + part.text.length * 15 * 0.6, 0);
  const command = `htop -u ${githubId} --sort-key=PERCENT_CPU`;
  const commandX = termX + padX + promptW;
  const commandW = command.length * 15 * 0.6;
  const typing = 1.1;
  const startAt = typing + 0.25;
  const stagger = 0.05;
  const total = startAt + stagger * screen.lines.length + 0.2;
  const ratio = (typing / total).toFixed(4);

  const controlsX = themeName === "mac" ? termX + 18 : themeName === "windows" ? termX + termW - 74 : termX + termW - 62;
  const svg = [];
  svg.push(`<?xml version="1.0" encoding="UTF-8"?>`);
  svg.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${Math.round(width * outputScale)}" height="${Math.round(height * outputScale)}" viewBox="0 0 ${width} ${height}" role="img" aria-label="htop card for ${escapeXml(githubId)}: ${model.tasks} repositories">`);
  svg.push(`<title>${escapeXml(theme.title(githubId))}</title>`);
  svg.push(`<defs>`);
  svg.push(`<style>
  .line-htop { opacity: 0; animation: htop-in 0.12s linear forwards; }
  @keyframes htop-in { to { opacity: 1; } }
  .typing-cursor { animation: typing-cursor-window ${total.toFixed(2)}s steps(1, end) forwards; }
  @keyframes typing-cursor-window { 0%, ${(Number(ratio) * 100).toFixed(2)}% { opacity: 1; } ${Math.min(100, Number(ratio) * 100 + 0.5).toFixed(2)}%, 100% { opacity: 0; } }
${REDUCED_MOTION_CSS}</style>`);
  svg.push(`<clipPath id="htop-command-clip"><rect x="${commandX}" y="${promptY - 16}" width="0" height="22"><animate attributeName="width" values="0;${(commandW + 6).toFixed(1)};${(commandW + 6).toFixed(1)}" keyTimes="0;${ratio};1" dur="${total.toFixed(2)}s" fill="freeze" /></rect></clipPath>`);
  svg.push(`</defs>`);
  svg.push(`<rect x="${termX}" y="${termY}" width="${termW}" height="${termH}" rx="10" fill="${theme.frameBg}"/>`);
  svg.push(`<rect x="${termX + 1}" y="${termY + headerH}" width="${termW - 2}" height="${termH - headerH - 1}" fill="${theme.bodyBg}"/>`);
  svg.push(`<rect x="${termX + 1}" y="${termY + 1}" width="${termW - 2}" height="${headerH}" rx="8" fill="${theme.headerBg}"/>`);
  if (themeName === "windows" && POWERSHELL_ICON_DATA_URI) {
    svg.push(`<image href="${POWERSHELL_ICON_DATA_URI}" x="${termX + 12}" y="${termY + 8}" width="24" height="24" />`);
  }
  svg.push(theme.controlsSvg(controlsX, termY + 20));
  svg.push(`<text x="${termX + termW / 2}" y="${termY + 25}" font-size="13" font-family="${font}" fill="#a8a8a8" text-anchor="middle">${escapeXml(theme.title(githubId))}</text>`);
  const spans = prompt.map((part) => `<tspan fill="${part.fill}">${escapeXml(part.text)}</tspan>`).join("");
  svg.push(`<text x="${termX + padX}" y="${promptY}" font-size="15" font-family="${font}" xml:space="preserve" textLength="${promptW.toFixed(1)}" lengthAdjust="spacingAndGlyphs">${spans}</text>`);
  svg.push(`<text x="${commandX}" y="${promptY}" font-size="15" font-family="${font}" fill="${theme.text}" clip-path="url(#htop-command-clip)">${escapeXml(command)}</text>`);
  svg.push(`<text class="typing-cursor" x="${commandX}" y="${promptY}" fill="${theme.palette.fg}" font-size="15" font-family="${font}">█<animate attributeName="x" values="${commandX};${(commandX + commandW + 2).toFixed(1)};${(commandX + commandW + 2).toFixed(1)}" keyTimes="0;${ratio};1" dur="${total.toFixed(2)}s" fill="freeze" /></text>`);
  svg.push(drawHtopGrid(screen, {
    x: termX + padX,
    y: gridY,
    charW,
    lineH,
    size,
    family: font,
    colors: terminalColors(theme),
    rowClass: () => "line-htop",
    rowStyle: (i) => `animation-delay:${(startAt + i * stagger).toFixed(2)}s`
  }));
  svg.push(`</svg>`);
  return svg.join("\n");
}

export async function generateHtopSvg(themeName, githubId, options = {}) {
  const theme = THEMES[themeName];
  if (!theme) {
    throw new Error(`Unknown theme: ${themeName}. Use one of: ${Object.keys(THEMES).join(", ")}`);
  }
  const data = await fetchHtopData(githubId);
  const model = buildHtopModel(data, { lines: options.lines, excludeRepos: options.excludeRepos ?? options.exclude });
  const login = model.login || githubId;
  const screen = buildHtopScreen(model);
  if (isBoot(themeName)) {
    return renderBootHtop(model, { githubId: login, scale: options.scale });
  }
  if (isEditor(themeName)) {
    return renderEditorHtop(model, screen, { githubId: login, scale: options.scale, scheme: options.scheme, ide: options.ide });
  }
  if (isWin98(themeName)) {
    return renderWin98Htop(themeName, model, screen, { githubId: login, scale: options.scale });
  }
  return renderTerminalHtop(themeName, model, screen, { githubId: login, scale: options.scale });
}
