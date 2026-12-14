// Contributors card: a repository's contributors as round ASCII avatars in a
// macOS-style terminal window. One design for every theme.
import { Jimp } from "jimp";

import { normalizeRepo, REDUCED_MOTION_CSS } from "./constants.js";
import { isBoot } from "./themes.js";
import { renderBootContributors } from "./boot/contributors.js";

const GITHUB_API_BASE = "https://api.github.com";
const MAX_PEOPLE = 30;
const RAMP = " .:-=+*#%@";
const FONT_STACK = "Menlo, Consolas, monospace";

function escapeXml(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

const luminance = (r, g, b) => 0.2126 * r + 0.7152 * g + 0.0722 * b;

// Accepts `repo=owner/name`, `user=owner&repo=name`, or a github.com URL.
export function resolveContributorsRepo(githubId, repoInput) {
  const raw = normalizeRepo(repoInput);
  if (!raw) {
    throw new Error("Query parameter 'repo' is required for the contributors card (e.g. repo=owner/name).");
  }
  const [first, second] = raw.split("/");
  const owner = second ? first : String(githubId ?? "").trim();
  const name = second ?? first;
  if (!owner || !name) {
    throw new Error("Use repo=owner/name, or user=owner together with repo=name.");
  }
  return { owner, name };
}

// Avatar diameter shrinks as the list grows so 30 people still fit a README-width card.
export function avatarLayout(count) {
  const diameter = count <= 6 ? 76 : count <= 12 ? 60 : count <= 24 ? 46 : 38;
  const font = diameter <= 46 ? 3.2 : 4;
  return {
    diameter,
    font,
    cols: Math.round(diameter / (font * 0.6)),
    rows: Math.round(diameter / font),
    small: diameter <= 46
  };
}

function githubHeaders() {
  const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN;
  const headers = {
    Accept: "application/vnd.github+json",
    "User-Agent": "github-readme-insight-terminal-ascii"
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  return { headers, token };
}

async function fetchContributors(owner, name) {
  const { headers, token } = githubHeaders();
  const url = `${GITHUB_API_BASE}/repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}/contributors?per_page=100`;
  const response = await fetch(url, { headers });
  if (response.status === 404) throw new Error("GitHub repository not found.");
  if (response.status === 403 || response.status === 429) {
    const resetEpoch = response.headers.get("x-ratelimit-reset");
    const resetHint = resetEpoch
      ? ` (reset at ${new Date(Number.parseInt(resetEpoch, 10) * 1000).toISOString()})`
      : "";
    if (!token && response.headers.get("x-ratelimit-remaining") === "0") {
      throw new Error(`GitHub API rate limit exceeded. Set GITHUB_TOKEN or GH_TOKEN to increase limit${resetHint}.`);
    }
    throw new Error(`GitHub API access forbidden (HTTP ${response.status})${resetHint}.`);
  }
  // 204: empty repository.
  if (response.status === 204) return [];
  if (!response.ok) throw new Error(`Failed to fetch GitHub API: HTTP ${response.status}`);
  const list = await response.json();
  return (Array.isArray(list) ? list : [])
    .filter((person) => person?.type === "User" && !String(person.login).endsWith("[bot]"))
    .slice(0, MAX_PEOPLE)
    .map((person) => ({ login: String(person.login), commits: Number(person.contributions ?? 0), avatarUrl: person.avatar_url }));
}

function avatarUrl(person) {
  const base = person.avatarUrl || `https://github.com/${encodeURIComponent(person.login)}.png`;
  return `${base}${base.includes("?") ? "&" : "?"}s=120`;
}

// Samples the avatar to exactly cols x rows cells and keeps the ones inside the circle.
// Auto-contrast per avatar so dark photos don't vanish on the dark terminal.
export function asciiCircle(image, { cols, rows }) {
  image.resize({ w: cols, h: rows });
  const pixels = [];
  for (let y = 0; y < rows; y += 1) {
    for (let x = 0; x < cols; x += 1) {
      const c = image.getPixelColor(x, y);
      pixels.push({ x, y, r: (c >>> 24) & 255, g: (c >>> 16) & 255, b: (c >>> 8) & 255 });
    }
  }
  const sorted = pixels.map((p) => luminance(p.r, p.g, p.b)).sort((a, b) => a - b);
  const lo = sorted[Math.floor(sorted.length * 0.03)];
  const hi = Math.max(lo + 1, sorted[Math.floor(sorted.length * 0.97)]);

  const grid = Array.from({ length: rows }, () => []);
  for (const p of pixels) {
    const dx = (p.x + 0.5 - cols / 2) / (cols / 2);
    const dy = (p.y + 0.5 - rows / 2) / (rows / 2);
    if (dx * dx + dy * dy > 1) {
      grid[p.y].push(null);
      continue;
    }
    const t = Math.min(1, Math.max(0, (luminance(p.r, p.g, p.b) - lo) / (hi - lo)));
    const ch = RAMP[Math.max(1, Math.round(t * (RAMP.length - 1)))];
    const lift = (1 - (0.35 + 0.65 * t)) * 0.5;
    // 16 levels per channel is plenty at this size and gives short #rgb colours that merge into runs.
    const hex = (v) => Math.round((v + (255 - v) * lift) / 17).toString(16);
    grid[p.y].push({ ch, fill: `#${hex(p.r)}${hex(p.g)}${hex(p.b)}` });
  }
  return grid;
}

async function loadAvatarGrid(person, layout) {
  try {
    const response = await fetch(avatarUrl(person));
    if (!response.ok) return null;
    const image = await Jimp.read(Buffer.from(await response.arrayBuffer()));
    return asciiCircle(image, layout);
  } catch {
    return null; // drawn as an empty ring with the initial
  }
}

// One <tspan> per run of same-coloured cells keeps big lists small.
function colorRuns(cells) {
  let out = "";
  let fill = null;
  let text = "";
  const flush = () => {
    if (!text) return;
    out += fill ? `<tspan fill="${fill}">${escapeXml(text)}</tspan>` : text;
    text = "";
  };
  for (const cell of cells) {
    const next = cell ? cell.fill : null;
    if (next !== fill) {
      flush();
      fill = next;
    }
    text += cell ? cell.ch : " ";
  }
  flush();
  return out;
}

function renderAvatar(svg, person, grid, { cx, cy, layout, index }) {
  const { diameter: d, rows, font, small } = layout;
  svg.push(`<g class="line-who" style="animation-delay:${(0.08 * index).toFixed(2)}s">`);
  svg.push(`<circle cx="${cx}" cy="${cy}" r="${d / 2 + 1.5}" fill="#323842" stroke="#4b5263"/>`);
  if (grid) {
    // Each row is stretched to exactly d px, so the art lines up with the ring in any monospace font.
    // The clip is set in style, not as an attribute: the reduced-motion / animate=0 rules lift every
    // [clip-path] attribute (the typing clips), and the avatar must stay round.
    svg.push(`<g transform="translate(${cx} ${cy})" style="clip-path:url(#avatar-clip-${d})">`);
    grid.forEach((cells, y) => {
      const spans = colorRuns(cells);
      const baseline = -d / 2 + y * (d / rows) + (d / rows) * 0.82;
      svg.push(`<text font-family="${FONT_STACK}" font-size="${font}" xml:space="preserve" x="${-d / 2}" y="${baseline.toFixed(2)}" textLength="${d}" lengthAdjust="spacingAndGlyphs">${spans}</text>`);
    });
    svg.push(`</g>`);
  } else {
    svg.push(`<text x="${cx}" y="${cy + d * 0.14}" font-size="${d * 0.4}" font-family="${FONT_STACK}" fill="#abb2bf" text-anchor="middle">${escapeXml(person.login[0]?.toUpperCase() ?? "?")}</text>`);
  }
  const max = small ? 9 : 12;
  const name = person.login.length > max ? `${person.login.slice(0, max - 1)}…` : person.login;
  svg.push(`<text x="${cx}" y="${cy + d / 2 + 14}" font-size="${small ? 9.5 : 11}" font-family="${FONT_STACK}" fill="#e5c07b" text-anchor="middle">${escapeXml(name)}</text>`);
  svg.push(`<text x="${cx}" y="${cy + d / 2 + (small ? 25 : 28)}" font-size="${small ? 8.5 : 10}" font-family="${FONT_STACK}" fill="#5c6370" text-anchor="middle">${person.commits}</text>`);
  svg.push(`</g>`);
}

function resolveOutputScale(input) {
  const parsed = Number.parseFloat(String(input ?? "1"));
  if (!Number.isFinite(parsed)) return 1;
  return Math.min(3, Math.max(0.05, parsed));
}

export function buildContributorsSvg({ owner, name }, people, grids, scale = 1) {
  const count = people.length;
  const layout = avatarLayout(Math.max(1, count));
  const d = layout.diameter;
  const gapX = Math.max(18, Math.round(d * 0.45));
  const labelH = layout.small ? 26 : 32;
  const cellW = d + gapX;
  const rowH = d + labelH + 12;
  const perRow = Math.max(1, Math.min(count, Math.floor(620 / cellW)));
  const gridRows = Math.max(1, Math.ceil(count / perRow));
  const padX = 28;
  const top = 80;
  const width = Math.round(Math.max(420, padX * 2 + perRow * cellW - gapX));
  const height = Math.round(top + (count ? gridRows * rowH : 30) + 12);
  const outputWidth = Math.round(width * scale);
  const outputHeight = Math.round(height * scale);
  const gridLeft = (width - (perRow * cellW - gapX)) / 2;
  const title = `contributors — ${name}`;
  const path = name.length > 28 ? `${name.slice(0, 27)}…` : name;

  const svg = [];
  svg.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${outputWidth}" height="${outputHeight}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeXml(`Contributors of ${owner}/${name}`)}">`);
  svg.push(`<title>${escapeXml(`Contributors of ${owner}/${name}`)}</title>`);
  svg.push(`<style>
  .line-who { opacity: 0; animation: show-who .35s ease forwards; }
  @keyframes show-who { to { opacity: 1; } }
  .cursor { animation: blink 1s steps(1, end) infinite; }
  @keyframes blink { 50% { opacity: 0; } }
${REDUCED_MOTION_CSS}</style>`);
  svg.push(`<defs><clipPath id="avatar-clip-${d}"><circle cx="0" cy="0" r="${d / 2}"/></clipPath></defs>`);
  svg.push(`<rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="10" fill="#282c34" stroke="#3e4451"/>`);
  svg.push(`<path d="M10.5 0.5h${width - 21}a10 10 0 0 1 10 10v20h-${width - 1}v-20a10 10 0 0 1 10-10z" fill="#21252b"/>`);
  svg.push(`<circle cx="20" cy="15" r="6" fill="#ff5f56"/><circle cx="40" cy="15" r="6" fill="#ffbd2e"/><circle cx="60" cy="15" r="6" fill="#27c93f"/>`);
  svg.push(`<text x="${width / 2}" y="20" font-size="12" font-family="${FONT_STACK}" fill="#9da5b4" text-anchor="middle">${escapeXml(title)}</text>`);
  svg.push(`<text x="${padX}" y="56" font-size="13" font-family="${FONT_STACK}"><tspan fill="#61afef">~/${escapeXml(path)}</tspan><tspan fill="#abb2bf"> $ git shortlog -sn</tspan><tspan class="cursor" fill="#abb2bf"> █</tspan></text>`);

  if (count === 0) {
    svg.push(`<text x="${padX}" y="${top + 14}" font-size="12" font-family="${FONT_STACK}" fill="#5c6370">no contributors yet</text>`);
  }
  people.forEach((person, index) => {
    const cx = gridLeft + (index % perRow) * cellW + d / 2;
    const cy = top + Math.floor(index / perRow) * rowH + d / 2;
    renderAvatar(svg, person, grids[index], { cx, cy, layout, index });
  });
  svg.push(`</svg>`);
  return svg.join("\n");
}

export async function generateContributorsSvg(themeName, githubId, options = {}) {
  const target = resolveContributorsRepo(githubId, options.repo);
  const people = await fetchContributors(target.owner, target.name);
  const layout = avatarLayout(Math.max(1, people.length));
  const grids = await Promise.all(people.map((person) => loadAvatarGrid(person, layout)));
  if (isBoot(themeName)) return renderBootContributors(target, people, grids, { scale: options.scale });
  return buildContributorsSvg(target, people, grids, resolveOutputScale(options.scale));
}
