import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { Jimp } from "jimp";

import { THEMES, isBoot, isEditor, isWin98 } from "./themes.js";
import { renderBootAscii } from "./boot/ascii.js";
import { renderWin98Ascii } from "./win98/ascii.js";
import { withSkin } from "./win98/skin.js";
import { renderEditorAscii } from "./editor/ascii.js";
import { avatarDataUri } from "./editor/avatar.js";
import { avatarToPaintBitmap } from "./win98/bitmap.js";
import { REDUCED_MOTION_CSS } from "./constants.js";

const GITHUB_API_BASE = "https://api.github.com";
// Solid shade blocks stay legible at small render sizes; thin-stroke glyphs
// (e.g. ".", "#", "%") blur into noise once cols is high enough for a
// recognizable portrait, since each cell then renders only a few px wide.
const ASCII_CHARS = " ░▒▓█";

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

function textWidth(text, fontSize = 16) {
  return text.length * (fontSize * 0.62);
}

function fitText(text, maxChars) {
  const chars = [...text];
  return chars.length > maxChars ? `${chars.slice(0, maxChars - 3).join("").replace(/[\s.,;:]+$/, "")}...` : text;
}

function promptPartsWidth(parts, fontSize = 16) {
  const promptCharFactor = 0.56;
  return parts.reduce((acc, part) => acc + (part.text.length * (fontSize * promptCharFactor)), 0);
}

function addTextSpans(parts, startX, y, fontSize = 16) {
  const spans = [];
  for (const part of parts) {
    spans.push(`<tspan fill="${part.fill}">${escapeXml(part.text)}</tspan>`);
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
  .line-ascii { opacity: 0; animation: show-ascii ${timeline.cycleDuration}s linear forwards; }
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
  @keyframes show-fetch { 0%, ${pct(Math.max(0, timeline.fetchStart - 0.01))}% { opacity: 0; } ${pct(timeline.fetchStart)}%, 100% { opacity: 1; } }
  @keyframes show-success { 0%, ${pct(Math.max(0, timeline.successAt - 0.01))}% { opacity: 0; } ${pct(timeline.successAt)}%, 100% { opacity: 1; } }
  @keyframes show-ascii { 0%, ${pct(Math.max(0, timeline.asciiAt - 0.01))}% { opacity: 0; } ${pct(timeline.asciiAt)}%, 100% { opacity: 1; } }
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

function resolveColorMode(input) {
  if (typeof input === "boolean") return input;
  const raw = String(input ?? "mono").trim().toLowerCase();
  return ["1", "true", "yes", "on", "color"].includes(raw);
}

function clampCols(input) {
  const parsed = Number.parseInt(String(input ?? ""), 10);
  if (!Number.isFinite(parsed)) return 50;
  return Math.min(140, Math.max(24, parsed));
}

function rgbToHex(r, g, b) {
  const c = (n) => Math.max(0, Math.min(255, n)).toString(16).padStart(2, "0");
  return `#${c(r)}${c(g)}${c(b)}`;
}

function luminance(r, g, b) {
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

async function fetchJson(url) {
  const githubToken = process.env.GITHUB_TOKEN || process.env.GH_TOKEN;
  const headers = {
    Accept: "application/vnd.github+json",
    "User-Agent": "github-readme-insight-terminal-ascii"
  };
  if (githubToken) {
    headers.Authorization = `Bearer ${githubToken}`;
  }

  const response = await fetch(url, { headers });
  if (!response.ok) {
    if (response.status === 404) {
      throw new Error("GitHub user not found.");
    }
    if (response.status === 403) {
      // Match the rate-limit guidance shown by the other cards instead of
      // leaking the raw API URL onto the card.
      const remaining = response.headers.get("x-ratelimit-remaining");
      const resetEpoch = response.headers.get("x-ratelimit-reset");
      const resetHint = resetEpoch
        ? ` (reset at ${new Date(Number.parseInt(resetEpoch, 10) * 1000).toISOString()})`
        : "";
      if (!githubToken && remaining === "0") {
        throw new Error(`GitHub API rate limit exceeded. Set GITHUB_TOKEN or GH_TOKEN to increase limit${resetHint}.`);
      }
      throw new Error(`GitHub API access forbidden (HTTP 403)${resetHint}.`);
    }
    throw new Error(`GitHub API error (HTTP ${response.status}).`);
  }
  return response.json();
}

export async function imageToAsciiGrid(imageSource, { cols = 100, color = false } = {}) {
  const image = await Jimp.read(imageSource);
  const width = cols;
  // Monospace glyphs are taller than wide; compress vertical samples.
  const height = Math.max(24, Math.round(cols * 0.58));
  image.resize({ w: width, h: height });

  const rows = [];
  for (let y = 0; y < height; y += 1) {
    const cells = [];
    for (let x = 0; x < width; x += 1) {
      const rgba = image.getPixelColor(x, y);
      const r = (rgba >>> 24) & 255;
      const g = (rgba >>> 16) & 255;
      const b = (rgba >>> 8) & 255;
      const a = rgba & 255;
      const lum = a < 16 ? 0 : luminance(r, g, b);
      const idx = Math.min(
        ASCII_CHARS.length - 1,
        Math.max(0, Math.floor((lum / 255) * (ASCII_CHARS.length - 1)))
      );
      const ch = ASCII_CHARS[idx];
      cells.push({
        ch: ch === " " ? " " : ch,
        fill: color ? rgbToHex(r, g, b) : null
      });
    }
    rows.push(cells);
  }
  return rows;
}

async function fetchAsciiProfile(githubId) {
  const profile = await fetchJson(`${GITHUB_API_BASE}/users/${encodeURIComponent(githubId)}`);
  const avatarUrl = profile.avatar_url
    ? `${profile.avatar_url}${profile.avatar_url.includes("?") ? "&" : "?"}s=480`
    : null;
  // ASCII grids are at most 140 columns and Paint bitmaps at most 160 px, so a 160 px photo is
  // enough and decodes ~9x fewer pixels than the 480 px one the editor preview needs.
  const smallAvatarUrl = profile.avatar_url
    ? `${profile.avatar_url}${profile.avatar_url.includes("?") ? "&" : "?"}s=160`
    : null;
  if (!avatarUrl) {
    throw new Error(`No avatar found for user '${githubId}'`);
  }
  return {
    login: profile.login || githubId,
    name: profile.name || profile.login || githubId,
    bio: profile.bio || "",
    avatarUrl,
    smallAvatarUrl
  };
}

function buildAsciiPrompt(themeName, githubId) {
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

function buildAsciiCommand(themeName, githubId) {
  // Mode (mono/color) is already shown in the success/meta lines below, so
  // the typed command stays identical between modes — that keeps the card
  // width identical too instead of the color render growing wider.
  if (themeName === "windows") {
    return `Get-GHAscii ${githubId}`;
  }
  if (themeName === "ubuntu") {
    return `ascii-avatar ${githubId}`;
  }
  return `github-cli ascii --user ${githubId}`;
}

function renderAsciiBlock(rows, { x, y, fontSize, charW, lineH, monoFill }) {
  const parts = [];
  for (let row = 0; row < rows.length; row += 1) {
    const lineY = y + row * lineH;
    const cells = rows[row];
    // Group consecutive same-color runs for smaller SVG.
    let run = "";
    let runFill = null;
    let runX = x;

    // Each run gets an explicit textLength so it occupies exactly
    // run.length * charW regardless of which monospace font the viewer
    // falls back to. Blank cells are never emitted as text: SVG collapses
    // consecutive spaces, which used to shift the rest of the row left.
    const flush = () => {
      if (!run) return;
      const runW = run.length * charW;
      parts.push(
        `<text x="${runX}" y="${lineY}" font-size="${fontSize}" font-family="Consolas, Menlo, monospace" fill="${runFill}" textLength="${runW}" lengthAdjust="spacingAndGlyphs">${escapeXml(run)}</text>`
      );
      runX += runW;
      run = "";
      runFill = null;
    };

    for (const cell of cells) {
      if (cell.ch === " ") {
        flush();
        runX += charW;
        continue;
      }
      const fill = cell.fill ?? monoFill;
      if (runFill === null) {
        runFill = fill;
        run = cell.ch;
        continue;
      }
      if (fill === runFill) {
        run += cell.ch;
      } else {
        flush();
        runFill = fill;
        run = cell.ch;
      }
    }
    flush();
  }
  return parts.join("\n");
}

export async function generateAsciiAvatarSvg(themeName, githubId, options = {}) {
  const palette = (THEMES[themeName] ?? THEMES.mac).palette;
  const theme = THEMES[themeName];
  if (!theme) {
    throw new Error(`Unknown theme: ${themeName}. Use one of: ${Object.keys(THEMES).join(", ")}`);
  }

  const color = resolveColorMode(options.color ?? options.mode);
  const cols = clampCols(options.cols ?? options.size);
  const profile = await fetchAsciiProfile(githubId);

  if (isBoot(themeName)) {
    let art;
    try {
      art = await imageToAsciiGrid(profile.smallAvatarUrl, { cols, color });
    } catch (error) {
      throw new Error(`Failed to process avatar image for '${githubId}': ${error?.message ?? error}`);
    }
    return renderBootAscii(art, { githubId, scale: options.scale, color });
  }

  // The editor theme shows the photo itself (an image preview), not ASCII art.
  if (isEditor(themeName)) {
    const photo = await avatarDataUri(profile.avatarUrl, 400);
    if (!photo) throw new Error(`Failed to process avatar image for '${githubId}'`);
    return renderEditorAscii(profile, photo, { githubId, scale: options.scale, scheme: options.scheme, ide: options.ide });
  }

  if (isWin98(themeName)) {
    let bitmap;
    try {
      bitmap = await avatarToPaintBitmap(profile.smallAvatarUrl, { cols, color });
    } catch (error) {
      throw new Error(`Failed to process avatar image for '${githubId}': ${error?.message ?? error}`);
    }
    return withSkin(themeName, () => renderWin98Ascii(profile, bitmap, { githubId, scale: options.scale, color }));
  }

  let asciiRows;
  try {
    asciiRows = await imageToAsciiGrid(profile.smallAvatarUrl, { cols, color });
  } catch (error) {
    throw new Error(`Failed to process avatar image for '${githubId}': ${error?.message ?? error}`);
  }

  // The ascii portrait grid keeps its own fixed cell size regardless of
  // output scale (block glyphs stay legible small). The surrounding chrome
  // (prompt/log/name) does not have that property, so its layout is scaled
  // up by chromeScale to stay legible at the small display scales the
  // portrait can tolerate — cols is lowered instead to keep the total
  // canvas (and therefore output size) from growing along with it.
  const fontSize = 32;
  const chromeScale = 2.8;
  const uiFontSize = 28 * chromeScale;
  const titleFontSize = 24 * chromeScale;
  const nameFontSize = 42 * chromeScale;
  const loginFontSize = 32 * chromeScale;
  const metaFontSize = 24 * chromeScale;
  const charW = fontSize * 0.6;
  const lineH = fontSize + 8;
  const asciiW = Math.ceil(cols * charW);
  const asciiH = Math.ceil(asciiRows.length * lineH);

  const termX = 28 * chromeScale;
  const termY = 28 * chromeScale;
  const headerH = 72 * chromeScale;
  const promptY = 140 * chromeScale;
  const contentX = 56 * chromeScale;
  const contentY = 260 * chromeScale;
  const infoGap = 56 * chromeScale;
  // Widen the info column for long names/logins. Factors are deliberately
  // generous (bold DejaVu Sans ~0.65em, mono fallbacks ~0.6em) so the text
  // stays inside the frame on Linux, not only with Segoe UI/Consolas.
  const infoW = Math.max(
    420 * chromeScale,
    [...(profile.name || "")].length * nameFontSize * 0.66,
    ([...(profile.login || "")].length + 1) * loginFontSize * 0.62
  );
  const contentH = Math.max(asciiH, 220 * chromeScale);
  const fetchLineY = promptY + 42 * chromeScale;
  const successLineY = fetchLineY + 38 * chromeScale;
  const bottomPromptY = contentY + contentH + 48 * chromeScale;
  const termBottomPadding = 40 * chromeScale;

  const promptParts = buildAsciiPrompt(themeName, githubId);
  const commandText = buildAsciiCommand(themeName, githubId);
  const maxPromptCommandWidth = Math.max(
    ...["mac", "windows", "ubuntu"].map((themeVariant) => {
      const p = buildAsciiPrompt(themeVariant, githubId);
      const c = buildAsciiCommand(themeVariant, githubId);
      return promptPartsWidth(p, uiFontSize) + 3 + textWidth(c, uiFontSize);
    })
  );

  const minWidthForPrompt = Math.ceil(contentX + maxPromptCommandWidth + 80);
  const minWidthForContent = Math.ceil(contentX + asciiW + infoGap + infoW + 56 * chromeScale);
  const width = Math.max(1200, minWidthForPrompt, minWidthForContent);
  const termW = width - termX * 2;
  const termBodyTop = termY + headerH;
  const termH = bottomPromptY + termBottomPadding - termY;
  const height = termY + termH + 28;
  // High-res ASCII portraits need a smaller default display scale.
  const outputScale = resolveOutputScale(options.scale ?? 0.28);
  const outputWidth = Math.round(width * outputScale);
  const outputHeight = Math.round(height * outputScale);

  const promptStartX = contentX;
  const promptW = promptPartsWidth(promptParts, uiFontSize);
  const commandW = textWidth(commandText, uiFontSize);
  const commandX = promptStartX + promptW + 4;
  const commandClipId = "ascii-command-typing-clip";
  const fetchClipId = "ascii-fetch-typing-clip";
  const fetchText = "Fetching avatar from GitHub API...";
  const fetchWidth = textWidth(fetchText, metaFontSize);
  const modeLabel = color ? "color" : "mono";

  const timeline = {
    typingDuration: 1.2,
    fetchStart: 1.2,
    fetchDuration: 0.75,
    successAt: 1.95,
    asciiAt: 2.05,
    bottomAt: 2.4,
    blinkDuration: 0.8,
    cycleDuration: 2.4
  };
  timeline.typingRatio = (timeline.typingDuration / timeline.cycleDuration).toFixed(6);
  timeline.fetchStartRatio = (timeline.fetchStart / timeline.cycleDuration).toFixed(6);
  timeline.fetchEndRatio = ((timeline.fetchStart + timeline.fetchDuration) / timeline.cycleDuration).toFixed(6);

  const controlsY = termY + Math.round(headerH / 2);
  const controlsX = themeName === "mac"
    ? termX + 28 * chromeScale
    : (themeName === "windows" ? termX + termW - 74 * chromeScale : termX + termW - 62 * chromeScale);

  const infoX = contentX + asciiW + infoGap;
  const infoCenterY = contentY + Math.floor(asciiH / 2);
  const monoFill = theme.text;

  const svg = [];
  svg.push(`<?xml version="1.0" encoding="UTF-8"?>`);
  svg.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${outputWidth}" height="${outputHeight}" viewBox="0 0 ${width} ${height}" role="img" aria-label="ASCII avatar for ${escapeXml(githubId)}">`);
  svg.push(`<title>${escapeXml(theme.title(githubId))}</title>`);
  svg.push(`<defs>`);
  svg.push(`<style>${createAnimationCss(timeline)}${REDUCED_MOTION_CSS}</style>`);
  svg.push(`<clipPath id="${commandClipId}"><rect x="${commandX}" y="${promptY - 28 * chromeScale}" width="0" height="${40 * chromeScale}"><animate attributeName="width" values="0;${commandW + 8};${commandW + 8}" keyTimes="0;${timeline.typingRatio};1" dur="${timeline.cycleDuration}s" fill="freeze" /></rect></clipPath>`);
  svg.push(`<clipPath id="${fetchClipId}"><rect x="${promptStartX}" y="${fetchLineY - 28 * chromeScale}" width="0" height="${36 * chromeScale}"><animate attributeName="width" values="0;0;${fetchWidth + 8};${fetchWidth + 8}" keyTimes="0;${timeline.fetchStartRatio};${timeline.fetchEndRatio};1" dur="${timeline.cycleDuration}s" fill="freeze" /></rect></clipPath>`);
  svg.push(`</defs>`);

  svg.push(`<rect x="${termX}" y="${termY}" width="${termW}" height="${termH}" rx="14" fill="${theme.frameBg}"/>`);
  svg.push(`<rect x="${termX + 2}" y="${termBodyTop}" width="${termW - 4}" height="${termH - headerH - 2}" rx="0" fill="${theme.bodyBg}"/>`);
  svg.push(`<rect x="${termX + 2}" y="${termY + 2}" width="${termW - 4}" height="${headerH}" rx="12" fill="${theme.headerBg}"/>`);
  if (themeName === "windows" && POWERSHELL_ICON_DATA_URI) {
    svg.push(`<image href="${POWERSHELL_ICON_DATA_URI}" x="${termX + 18 * chromeScale}" y="${termY + 18 * chromeScale}" width="${36 * chromeScale}" height="${36 * chromeScale}" />`);
  }
  svg.push(theme.controlsSvg(controlsX, controlsY, chromeScale));
  svg.push(`<text x="${termX + termW / 2}" y="${termY + 44 * chromeScale}" font-size="${titleFontSize}" font-family="Consolas, Menlo, monospace" fill="#a8a8a8" text-anchor="middle">${escapeXml(theme.title(githubId))}</text>`);

  svg.push(addTextSpans(promptParts, promptStartX, promptY, uiFontSize));
  svg.push(`<text x="${commandX}" y="${promptY}" fill="${theme.text}" font-size="${uiFontSize}" font-family="Consolas, Menlo, monospace" clip-path="url(#${commandClipId})">${escapeXml(commandText)}</text>`);
  svg.push(`<text class="typing-cursor" x="${commandX}" y="${promptY}" fill="${palette.fg}" font-size="${uiFontSize}" font-family="Consolas, Menlo, monospace">█<animate attributeName="x" values="${commandX};${commandX + commandW + 2};${commandX + commandW + 2}" keyTimes="0;${timeline.typingRatio};1" dur="${timeline.cycleDuration}s" fill="freeze" /></text>`);

  svg.push(`<g class="line-fetch">`);
  svg.push(`<text x="${promptStartX}" y="${fetchLineY}" fill="${palette.mute}" font-size="${metaFontSize}" font-family="Consolas, Menlo, monospace" clip-path="url(#${fetchClipId})">${escapeXml(fetchText)}</text>`);
  svg.push(`</g>`);

  svg.push(`<g class="line-success">`);
  svg.push(`<text x="${promptStartX}" y="${successLineY}" font-size="${metaFontSize}" font-family="Consolas, Menlo, monospace"><tspan fill="${palette.green}">\u2714 </tspan><tspan fill="${theme.text}">${escapeXml(`Success! Generated ${modeLabel} ASCII avatar for '${githubId}'.`)}</tspan></text>`);
  svg.push(`</g>`);

  svg.push(`<g class="line-ascii">`);
  svg.push(renderAsciiBlock(asciiRows, {
    x: contentX,
    y: contentY,
    fontSize,
    charW,
    lineH,
    monoFill
  }));

  svg.push(`<text x="${infoX}" y="${infoCenterY - 18 * chromeScale}" font-size="${nameFontSize}" font-family="Segoe UI, Arial, sans-serif" fill="${palette.accent}" font-weight="700">${escapeXml(profile.name)}</text>`);
  svg.push(`<text x="${infoX}" y="${infoCenterY + 28 * chromeScale}" font-size="${loginFontSize}" font-family="Consolas, Menlo, monospace" fill="${theme.accentSuccess}">@${escapeXml(profile.login)}</text>`);
  svg.push(`<text x="${infoX}" y="${infoCenterY + 72 * chromeScale}" font-size="${metaFontSize}" font-family="Segoe UI, Arial, sans-serif" fill="${palette.mute}">${color ? "color ascii" : "mono ascii"} · ${cols} cols</text>`);
  if (profile.bio) {
    // Budget by the space left inside the frame, not a fixed char count.
    // 0.58em is a conservative average for proportional sans fallbacks
    // (DejaVu Sans is wider than Segoe UI/Arial), so it fits everywhere.
    const infoRight = termX + termW - 40 * chromeScale;
    const maxBioChars = Math.max(8, Math.floor((infoRight - infoX) / (metaFontSize * 0.58)));
    const bio = fitText(profile.bio, maxBioChars);
    svg.push(`<text x="${infoX}" y="${infoCenterY + 112 * chromeScale}" font-size="${metaFontSize}" font-family="Segoe UI, Arial, sans-serif" fill="${palette.mute}">${escapeXml(bio)}</text>`);
  }
  svg.push(`</g>`);

  svg.push(`<g class="line-bottom">`);
  svg.push(addTextSpans(promptParts, promptStartX, bottomPromptY, uiFontSize));
  svg.push(`<text class="cursor" x="${promptStartX + promptPartsWidth(promptParts, uiFontSize)}" y="${bottomPromptY}" fill="${palette.fg}" font-size="${uiFontSize}" font-family="Consolas, Menlo, monospace">█</text>`);
  svg.push(`</g>`);

  svg.push(`</svg>`);
  return svg.join("\n");
}

