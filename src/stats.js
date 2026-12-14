import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { fetchContributions, sumContributions } from "./githubContributions.js";
import { THEMES, isBoot, isEditor, isWin98 } from "./themes.js";
import { renderBootStats } from "./boot/stats.js";
import { renderWin98Stats } from "./win98/stats.js";
import { withSkin } from "./win98/skin.js";
import { renderEditorStats } from "./editor/stats.js";
import { avatarDataUri, sizedAvatarUrl } from "./editor/avatar.js";
import { REDUCED_MOTION_CSS } from "./constants.js";

const GITHUB_API_BASE = "https://api.github.com";
const ASCII_ACCENT = "░▒▓█▓▒░";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const POWERSHELL_ICON_PATH = path.resolve(__dirname, "..", "resources", "PowerShell_icon.svg");

function loadPowershellIconDataUri() {
  try {
    const raw = fs.readFileSync(POWERSHELL_ICON_PATH, "utf8");
    const base64 = Buffer.from(raw, "utf8").toString("base64");
    return `data:image/svg+xml;base64,${base64}`;
  } catch {
    return null;
  }
}

const POWERSHELL_ICON_DATA_URI = loadPowershellIconDataUri();

function escapeXml(text) {
  return String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function truncateFit(text, maxChars) {
  const t = String(text);
  if (t.length <= maxChars) return t;
  return `${t.slice(0, Math.max(1, maxChars - 1))}…`;
}

function formatNumber(value) {
  return Number(value ?? 0).toLocaleString("en-US");
}

function textWidth(text, fontSize = 16) {
  return text.length * (fontSize * 0.62);
}

function promptPartsWidth(parts, fontSize = 16) {
  const promptCharFactor = 0.56;
  return parts.reduce((acc, part) => acc + (part.text.length * (fontSize * promptCharFactor)), 0);
}

function addTextSpans(parts, startX, y, fontSize = 16) {
  const spans = [];
  for (const part of parts) {
    const safe = escapeXml(part.text);
    spans.push(`<tspan fill="${part.fill}">${safe}</tspan>`);
  }
  // textLength pins the prompt to the width the layout assumes, so the
  // command after it never overlaps when Consolas/Menlo fall back to a wider
  // font (Linux); preserve keeps the trailing "% " space inside that width.
  return `<text x="${startX}" y="${y}" font-size="${fontSize}" font-family="Consolas, Menlo, monospace" xml:space="preserve" textLength="${promptPartsWidth(parts, fontSize)}" lengthAdjust="spacingAndGlyphs">${spans.join("")}</text>`;
}

function createAnimationCss(timeline) {
  const pct = (seconds) => ((seconds / timeline.cycleDuration) * 100).toFixed(4);

  return `
  .line-fetch { opacity: 0; animation: show-fetch ${timeline.cycleDuration}s linear forwards; }
  .line-success { opacity: 0; animation: show-success ${timeline.cycleDuration}s linear forwards; }
  .line-stats { opacity: 0; animation: show-stats ${timeline.cycleDuration}s linear forwards; }
  .line-bottom { opacity: 0; animation: show-bottom ${timeline.cycleDuration}s linear forwards; }
  .cursor {
    opacity: 1;
    visibility: hidden;
    animation: cursor-window ${timeline.cycleDuration}s steps(1, end) forwards, blink ${timeline.blinkDuration}s steps(1,end) infinite;
  }
  .typing-cursor {
    opacity: 1;
    animation: typing-cursor-window ${timeline.cycleDuration}s steps(1, end) forwards;
  }
  .fetch-typing-cursor {
    display: none;
  }
  @keyframes show-fetch { 0%, ${pct(Math.max(0, timeline.fetchStart - 0.01))}% { opacity: 0; } ${pct(timeline.fetchStart)}%, 100% { opacity: 1; } }
  @keyframes show-success { 0%, ${pct(Math.max(0, timeline.successAt - 0.01))}% { opacity: 0; } ${pct(timeline.successAt)}%, 100% { opacity: 1; } }
  @keyframes show-stats { 0%, ${pct(Math.max(0, timeline.statsAt - 0.01))}% { opacity: 0; } ${pct(timeline.statsAt)}%, 100% { opacity: 1; } }
  @keyframes show-bottom { 0%, ${pct(Math.max(0, timeline.bottomAt - 0.01))}% { opacity: 0; } ${pct(timeline.bottomAt)}%, 100% { opacity: 1; } }
  @keyframes cursor-window { 0%, ${pct(Math.max(0, timeline.bottomAt - 0.01))}% { visibility: hidden; } ${pct(timeline.bottomAt)}%, 100% { visibility: visible; } }
  @keyframes typing-cursor-window { 0%, ${pct(timeline.typingDuration)}% { opacity: 1; } ${pct(Math.min(timeline.cycleDuration, timeline.typingDuration + 0.01))}%, 100% { opacity: 0; } }
  @keyframes blink { 0%,49% { opacity: 1; } 50%,100% { opacity: 0; } }
  `;
}

function resolveOutputScale(input) {
  const parsed = Number.parseFloat(String(input ?? "1"));
  if (!Number.isFinite(parsed)) return 1;
  return Math.min(3, Math.max(0.05, parsed));
}

async function fetchJson(url) {
  const githubToken = process.env.GITHUB_TOKEN || process.env.GH_TOKEN;
  const logTokenUsage = ["1", "true", "yes", "on"].includes(String(process.env.LOG_GITHUB_TOKEN_USAGE ?? "").toLowerCase());
  const headers = {
    Accept: "application/vnd.github+json",
    "User-Agent": "github-readme-insight-terminal-ascii"
  };

  if (githubToken) {
    headers.Authorization = `Bearer ${githubToken}`;
  }

  if (logTokenUsage) {
    console.log(`[github-api][stats] token-used=${Boolean(githubToken)} url=${url}`);
  }

  const response = await fetch(url, {
    headers
  });

  if (!response.ok) {
    if (response.status === 403) {
      const remaining = response.headers.get("x-ratelimit-remaining");
      const resetEpoch = response.headers.get("x-ratelimit-reset");
      const hasToken = Boolean(githubToken);
      const resetHint = resetEpoch
        ? ` (reset at ${new Date(Number.parseInt(resetEpoch, 10) * 1000).toISOString()})`
        : "";

      if (!hasToken && remaining === "0") {
        throw new Error(`GitHub API rate limit exceeded. Set GITHUB_TOKEN or GH_TOKEN to increase limit${resetHint}.`);
      }

      throw new Error(`GitHub API access forbidden (HTTP 403)${resetHint}.`);
    }

    throw new Error(`Failed to fetch GitHub API: HTTP ${response.status}`);
  }

  return response.json();
}

async function fetchAllRepos(username) {
  const repos = [];
  let page = 1;

  while (true) {
    const url = `${GITHUB_API_BASE}/users/${encodeURIComponent(username)}/repos?type=owner&per_page=100&page=${page}`;
    const chunk = await fetchJson(url);
    if (!Array.isArray(chunk) || chunk.length === 0) {
      break;
    }

    repos.push(...chunk);
    if (chunk.length < 100) {
      break;
    }

    page += 1;
    if (page > 10) {
      break;
    }
  }

  return repos;
}

async function fetchSearchCount(query) {
  const url = `${GITHUB_API_BASE}/search/issues?q=${encodeURIComponent(query)}&per_page=1`;
  const data = await fetchJson(url);
  return data?.total_count ?? 0;
}

async function fetchStatsData(username) {
  const contributions = await fetchContributions(username);

  let profile = null;
  let repos = [];
  let totalPRs = 0;
  let totalIssues = 0;
  let ossContribs = 0;
  let partial = false;

  try {
    profile = await fetchJson(`${GITHUB_API_BASE}/users/${encodeURIComponent(username)}`);
  } catch {
    partial = true;
  }

  try {
    repos = await fetchAllRepos(username);
  } catch {
    partial = true;
  }

  try {
    [totalPRs, totalIssues, ossContribs] = await Promise.all([
      fetchSearchCount(`author:${username} type:pr`),
      fetchSearchCount(`author:${username} type:issue`),
      fetchSearchCount(`author:${username} type:pr is:merged -user:${username}`),
    ]);
  } catch {
    partial = true;
  }

  const ownedRepos = repos.filter((repo) => !repo.fork);
  const totalStars = ownedRepos.reduce((acc, repo) => acc + Number(repo.stargazers_count ?? 0), 0);
  const totalForks = ownedRepos.reduce((acc, repo) => acc + Number(repo.forks_count ?? 0), 0);
  const totalContributionsYear = sumContributions(contributions);
  const fallbackLogin = profile?.login || username;

  return {
    name: profile?.name || fallbackLogin,
    login: fallbackLogin,
    avatarUrl: profile?.avatar_url ?? null,
    totalStars,
    totalForks,
    totalPRs,
    totalIssues,
    ossContribs,
    contributionsYear: totalContributionsYear,
    partial
  };
}

function buildStatsRows(data) {
  return [
    { label: "OSS Contribs", value: formatNumber(data.ossContribs) },
    { label: "Total PRs", value: formatNumber(data.totalPRs) },
    { label: "Total Issues", value: formatNumber(data.totalIssues) },
    { label: "Total Stars", value: formatNumber(data.totalStars) },
    { label: "Total Forks", value: formatNumber(data.totalForks) },
    { label: "Contributions (1y)", value: formatNumber(data.contributionsYear) }
  ];
}

function buildStatsPrompt(themeName, githubId) {
  const palette = (THEMES[themeName] ?? THEMES.mac).palette;
  if (themeName === "windows") {
    return [
      { text: "PS ", fill: palette.purple },
      { text: `C:\\Users\\${githubId}`, fill: palette.yellow },
      { text: "> ", fill: palette.fg }
    ];
  }

  if (themeName === "ubuntu") {
    return [
      { text: `${githubId}@ubuntu`, fill: palette.green },
      { text: ":~", fill: palette.fg },
      { text: "$ ", fill: palette.fg }
    ];
  }

  return [
    { text: `${githubId}@MacBook`, fill: palette.green },
    { text: " ~ ", fill: palette.blue },
    { text: "% ", fill: palette.fg }
  ];
}

function buildStatsCommand(themeName, githubId) {
  if (themeName === "windows") {
    return `Get-GHProfile ${githubId}`;
  }

  if (themeName === "ubuntu") {
    return `gh user view ${githubId}`;
  }

  return `gh api users/${githubId}`;
}

export async function generateStatsSvg(themeName, githubId, options = {}) {
  const palette = (THEMES[themeName] ?? THEMES.mac).palette;
  const theme = THEMES[themeName];
  if (!theme) {
    throw new Error(`Unknown theme: ${themeName}. Use one of: ${Object.keys(THEMES).join(", ")}`);
  }

  const data = await fetchStatsData(githubId);
  if (isBoot(themeName)) {
    return renderBootStats(data, { githubId, scale: options.scale });
  }
  if (isEditor(themeName)) {
    const avatar = await avatarDataUri(sizedAvatarUrl(data.avatarUrl, 240), 192);
    return renderEditorStats(data, { githubId, scale: options.scale, scheme: options.scheme, ide: options.ide, avatar });
  }
  if (isWin98(themeName)) {
    return withSkin(themeName, () => renderWin98Stats(data, { githubId, scale: options.scale }));
  }
  const statsRows = buildStatsRows(data);

  const termX = 20;
  const termY = 20;
  const headerH = 40;
  const promptY = 86;
  const statsCardX = 44;
  const statsCardY = 152;
  const statsCardH = 130;
  const stripWidth = 150;
  const fetchLineY = promptY + 22;
  const successLineY = fetchLineY + 20;
  const bottomPromptY = statsCardY + statsCardH + 28;
  const termBottomPadding = 24;

  const promptParts0 = buildStatsPrompt(themeName, githubId);
  const commandText0 = buildStatsCommand(themeName, githubId);
  const maxPromptCommandWidth = Math.max(
    ...["mac", "windows", "ubuntu"].map((themeVariant) => {
      const promptParts = buildStatsPrompt(themeVariant, githubId);
      const commandText = buildStatsCommand(themeVariant, githubId);
      return promptPartsWidth(promptParts, 15) + 3 + textWidth(commandText, 15);
    })
  );
  const minWidthForPrompt = Math.ceil(44 + maxPromptCommandWidth + 60);
  const minWidthForCard = 620 + stripWidth;
  const width = Math.max(minWidthForCard, minWidthForPrompt);

  const termW = width - 40;
  const statsCardW = width - 88;

  const termBodyTop = termY + headerH;
  const termH = bottomPromptY + termBottomPadding - termY;
  const height = termY + termH + 20;
  const outputScale = resolveOutputScale(options.scale);
  const outputWidth = Math.round(width * outputScale);
  const outputHeight = Math.round(height * outputScale);

  const contentX0 = statsCardX + stripWidth;
  const paddingX = contentX0 + 24;
  const rowHeight = 28;
  const rowStartY = statsCardY + statsCardH / 2 - rowHeight;
  const leftColX = paddingX;
  const rightColX = contentX0 + Math.round((statsCardW - stripWidth) * 0.52);

  const borderColor = palette.border;
  const labelColor = palette.mute;
  const valueColor = theme.text;
  const titleColor = palette.accent;
  const iconColor = theme.accentSuccess;
  const stripHandle = data.partial ? `@${data.login} *` : `@${data.login}`;
  const promptParts = promptParts0;
  const promptStartX = 44;
  const commandText = commandText0;
  const promptW = promptPartsWidth(promptParts, 15);
  const commandW = textWidth(commandText, 15);
  const commandX = promptStartX + promptW + 3;
  const commandWidth = commandW;
  const commandClipId = "stats-command-typing-clip";
  const fetchClipId = "stats-fetch-typing-clip";
  const fetchText = "Fetching data from GitHub API...";
  const fetchWidth = textWidth(fetchText, 13);
  const successText = `\u2714 Success! Generated GitHub stats for '${githubId}'.`;

  const timeline = {
    typingDuration: 1.2,
    fetchStart: 1.2,
    fetchDuration: 0.75,
    successAt: 1.95,
    statsAt: 2.05,
    bottomAt: 2.4,
    blinkDuration: 0.8,
    cycleDuration: 2.4
  };
  timeline.typingRatio = (timeline.typingDuration / timeline.cycleDuration).toFixed(6);
  timeline.fetchStartRatio = (timeline.fetchStart / timeline.cycleDuration).toFixed(6);
  timeline.fetchEndRatio = ((timeline.fetchStart + timeline.fetchDuration) / timeline.cycleDuration).toFixed(6);

  const leftRows = statsRows.slice(0, 3);
  const rightRows = statsRows.slice(3);
  // Right-aligned values sit past the longest label plus the widest value,
  // sized for wide sans fallbacks (Verdana/DejaVu ~0.6em) so a label like
  // "Contributions (1y)" never runs into its number on Linux.
  const valueAnchor = (rows, colX, minOffset) => {
    const labelW = Math.max(...rows.map((r) => r.label.length)) * 14 * 0.6;
    const valueW = Math.max(...rows.map((r) => String(r.value).length)) * 15 * 0.66;
    return colX + Math.max(minOffset, Math.ceil(12 + labelW + 10 + valueW));
  };
  const leftValueX = valueAnchor(leftRows, leftColX, 160);
  const rightValueX = Math.min(
    valueAnchor(rightRows, rightColX, 190),
    statsCardX + statsCardW - 20
  );

  const controlsY = termY + 20;
  const controlsX = themeName === "mac"
    ? termX + 18
    : (themeName === "windows" ? termX + termW - 74 : termX + termW - 62);

  const svg = [];
  svg.push(`<?xml version="1.0" encoding="UTF-8"?>`);
  svg.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${outputWidth}" height="${outputHeight}" viewBox="0 0 ${width} ${height}" role="img" aria-label="GitHub stats card for ${escapeXml(githubId)}">`);
  svg.push(`<title>${escapeXml(theme.title(githubId))}</title>`);
  svg.push(`<defs>`);
  svg.push(`<style>${createAnimationCss(timeline)}${REDUCED_MOTION_CSS}</style>`);
  svg.push(`<clipPath id="${commandClipId}"><rect x="${commandX}" y="${promptY - 16}" width="0" height="22"><animate attributeName="width" values="0;${commandWidth + 6};${commandWidth + 6}" keyTimes="0;${timeline.typingRatio};1" dur="${timeline.cycleDuration}s" fill="freeze" /></rect></clipPath>`);
  svg.push(`<clipPath id="${fetchClipId}"><rect x="${promptStartX}" y="${fetchLineY - 16}" width="0" height="20"><animate attributeName="width" values="0;0;${fetchWidth + 6};${fetchWidth + 6}" keyTimes="0;${timeline.fetchStartRatio};${timeline.fetchEndRatio};1" dur="${timeline.cycleDuration}s" fill="freeze" /></rect></clipPath>`);
  svg.push(`</defs>`);

  svg.push(`<rect x="${termX}" y="${termY}" width="${termW}" height="${termH}" rx="10" fill="${theme.frameBg}"/>`);
  svg.push(`<rect x="${termX + 1}" y="${termBodyTop}" width="${termW - 2}" height="${termH - headerH - 1}" rx="0" fill="${theme.bodyBg}"/>`);
  svg.push(`<rect x="${termX + 1}" y="${termY + 1}" width="${termW - 2}" height="${headerH}" rx="8" fill="${theme.headerBg}"/>`);
  if (themeName === "windows" && POWERSHELL_ICON_DATA_URI) {
    svg.push(`<image href="${POWERSHELL_ICON_DATA_URI}" x="${termX + 12}" y="${termY + 8}" width="24" height="24" />`);
  }
  svg.push(theme.controlsSvg(controlsX, controlsY));
  svg.push(`<text x="${termX + termW / 2}" y="${termY + 25}" font-size="13" font-family="Consolas, Menlo, monospace" fill="#a8a8a8" text-anchor="middle">${escapeXml(theme.title(githubId))}</text>`);

  svg.push(addTextSpans(promptParts, promptStartX, promptY, 15));
  svg.push(`<text x="${commandX}" y="${promptY}" fill="${theme.text}" font-size="15" font-family="Consolas, Menlo, monospace" clip-path="url(#${commandClipId})">${escapeXml(commandText)}</text>`);
  svg.push(`<text class="typing-cursor" x="${commandX}" y="${promptY}" fill="${palette.fg}" font-size="15" font-family="Consolas, Menlo, monospace">█<animate attributeName="x" values="${commandX};${commandX + commandWidth + 2};${commandX + commandWidth + 2}" keyTimes="0;${timeline.typingRatio};1" dur="${timeline.cycleDuration}s" fill="freeze" /></text>`);

  svg.push(`<g class="line-fetch">`);
  svg.push(`<text x="${promptStartX}" y="${fetchLineY}" fill="${palette.mute}" font-size="13" font-family="Consolas, Menlo, monospace" clip-path="url(#${fetchClipId})">${escapeXml(fetchText)}</text>`);
  svg.push(`</g>`);

  svg.push(`<g class="line-success">`);
  svg.push(`<text x="${promptStartX}" y="${successLineY}" font-size="13" font-family="Consolas, Menlo, monospace"><tspan fill="${palette.green}">\u2714 </tspan><tspan fill="${theme.text}">${escapeXml(`Success! Generated GitHub stats for '${githubId}'.`)}</tspan></text>`);
  svg.push(`</g>`);

  const stripCenterX = statsCardX + stripWidth / 2;
  const stripCenterY = statsCardY + statsCardH / 2;

  svg.push(`<g class="line-stats">`);
  svg.push(`<rect x="${statsCardX}" y="${statsCardY}" width="${statsCardW}" height="${statsCardH}" rx="12" fill="${theme.bodyBg}" stroke="${borderColor}"/>`);
  svg.push(`<text x="${stripCenterX}" y="${stripCenterY - 30}" font-size="13" font-family="Consolas, Menlo, monospace" fill="${titleColor}" text-anchor="middle" letter-spacing="2">${ASCII_ACCENT}</text>`);
  svg.push(`<text x="${stripCenterX}" y="${stripCenterY - 9}" font-size="17" font-family="Consolas, Menlo, monospace" fill="${titleColor}" font-weight="700" text-anchor="middle" letter-spacing="1">GITHUB</text>`);
  svg.push(`<text x="${stripCenterX}" y="${stripCenterY + 12}" font-size="17" font-family="Consolas, Menlo, monospace" fill="${titleColor}" font-weight="700" text-anchor="middle" letter-spacing="1">STATS</text>`);
  svg.push(`<text x="${stripCenterX}" y="${stripCenterY + 32}" font-size="11" font-family="Consolas, Menlo, monospace" fill="${labelColor}" text-anchor="middle">${escapeXml(truncateFit(stripHandle, 18))}</text>`);
  svg.push(`<line x1="${contentX0}" y1="${statsCardY + 16}" x2="${contentX0}" y2="${statsCardY + statsCardH - 16}" stroke="${borderColor}"/>`);

  for (let i = 0; i < leftRows.length; i += 1) {
    const y = rowStartY + i * rowHeight;
    const row = leftRows[i];
    svg.push(`<circle cx="${leftColX}" cy="${y - 5}" r="4" fill="${iconColor}"/>`);
    svg.push(`<text x="${leftColX + 12}" y="${y}" font-size="14" font-family="Segoe UI, Arial, sans-serif" fill="${labelColor}">${escapeXml(row.label)}</text>`);
    svg.push(`<text x="${leftValueX}" y="${y}" font-size="15" font-family="Segoe UI, Arial, sans-serif" fill="${valueColor}" font-weight="700" text-anchor="end">${escapeXml(row.value)}</text>`);
  }

  for (let i = 0; i < rightRows.length; i += 1) {
    const y = rowStartY + i * rowHeight;
    const row = rightRows[i];
    svg.push(`<circle cx="${rightColX}" cy="${y - 5}" r="4" fill="${iconColor}"/>`);
    svg.push(`<text x="${rightColX + 12}" y="${y}" font-size="14" font-family="Segoe UI, Arial, sans-serif" fill="${labelColor}">${escapeXml(row.label)}</text>`);
    svg.push(`<text x="${rightValueX}" y="${y}" font-size="15" font-family="Segoe UI, Arial, sans-serif" fill="${valueColor}" font-weight="700" text-anchor="end">${escapeXml(row.value)}</text>`);
  }
  svg.push(`</g>`);

  svg.push(`<g class="line-bottom">`);
  svg.push(addTextSpans(promptParts, promptStartX, bottomPromptY, 15));
  svg.push(`<text class="cursor" x="${promptStartX + promptPartsWidth(promptParts, 15)}" y="${bottomPromptY}" fill="${palette.fg}" font-size="15" font-family="Consolas, Menlo, monospace">█</text>`);
  svg.push(`</g>`);

  svg.push(`</svg>`);
  return svg.join("\n");
}