import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

import express from "express";
import { generateErrorSvg } from "./errorCard.js";
import { generateSvg, getAvailableRenderTypes } from "./renderer.js";
import { createTtlCache } from "./cache.js";
import { normalizeUser } from "./constants.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
try {
  const envPath = resolve(__dirname, "..", ".env");
  const lines = readFileSync(envPath, "utf8").split("\n");
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const val = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, "");
    if (key && !(key in process.env)) process.env[key] = val;
  }
} catch {
}
import { THEMES } from "./themes.js";

const app = express();
const PORT = Number.parseInt(process.env.PORT ?? "8000", 10);

function envInt(name, fallback) {
  const parsed = Number.parseInt(String(process.env[name] ?? ""), 10);
  return Number.isNaN(parsed) ? fallback : parsed;
}

const CACHE_TTL_SECONDS = Math.max(0, envInt("CACHE_TTL_SECONDS", 1800));
const CACHE_MAX_ENTRIES = Math.max(0, envInt("CACHE_MAX_ENTRIES", 500));
const MAX_CACHE_SECONDS = 86400;

// Browsers/camo use max-age; s-maxage lets Vercel's CDN serve repeats without invoking the function,
// and stale-while-revalidate keeps cards up while a refresh happens in the background.
function cacheControlFor(ttlSeconds) {
  return ttlSeconds > 0
    ? `public, max-age=${ttlSeconds}, s-maxage=${ttlSeconds}, stale-while-revalidate=86400`
    : "no-store";
}

// cache_seconds can only extend the server default, never shorten it. Invalid
// values fall back to the default, and a disabled cache stays disabled.
function cacheSecondsFor(raw) {
  if (CACHE_TTL_SECONDS === 0) return 0;
  const parsed = Number.parseInt(String(raw ?? ""), 10);
  if (Number.isNaN(parsed)) return CACHE_TTL_SECONDS;
  return Math.min(MAX_CACHE_SECONDS, Math.max(CACHE_TTL_SECONDS, parsed));
}
// URL builder page served at the bare site root. Falls back to a redirect if the file is missing.
let BUILDER_HTML = null;
try {
  BUILDER_HTML = readFileSync(new URL("./builder.html", import.meta.url), "utf8");
} catch {
}
const REPO_URL = "https://github.com/seuthootDev/github-readme-insight-terminal-ascii";

const svgCache = createTtlCache({ ttlMs: CACHE_TTL_SECONDS * 1000, maxEntries: CACHE_MAX_ENTRIES });

function sendErrorCard(res, { theme, user, type, message, scheme, ide }) {
  const svg = generateErrorSvg(theme, { user, type, message, scheme, ide });
  res.set("Cache-Control", "no-store");
  res.type("image/svg+xml").status(200).send(svg);
}

async function handleSvgRequest(req, res, forcedType = null) {
  const repo = String(req.query.repo ?? "").trim() || undefined;
  // The repo and contributors cards can take everything from repo=owner/name, so user becomes optional there.
  const user = normalizeUser(req.query.user) || (repo?.includes("/") ? repo.split("/")[0] : "");
  const theme = String(req.query.theme ?? "mac").trim().toLowerCase() || "mac";
  const renderType = String(forcedType ?? req.params.type ?? "graph").trim().toLowerCase();
  const topRaw = req.query.top;
  const topParsed = Number.parseInt(String(topRaw ?? ""), 10);
  const topN = Number.isNaN(topParsed) ? undefined : Math.min(12, Math.max(6, topParsed));
  const scaleRaw = req.query.scale;
  const scaleParsed = Number.parseFloat(String(scaleRaw ?? ""));
  const scale = Number.isFinite(scaleParsed) ? scaleParsed : undefined;
  const colorRaw = String(req.query.color ?? req.query.mode ?? "").trim().toLowerCase();
  const color = colorRaw
    ? ["1", "true", "yes", "on", "color"].includes(colorRaw)
    : undefined;
  const colsRaw = req.query.cols ?? req.query.size;
  const colsParsed = Number.parseInt(String(colsRaw ?? ""), 10);
  const cols = Number.isNaN(colsParsed) ? undefined : colsParsed;
  const linesParsed = Number.parseInt(String(req.query.lines ?? ""), 10);
  const lines = Number.isNaN(linesParsed) ? undefined : linesParsed;
  const stateRaw = String(req.query.state ?? "").trim().toLowerCase();
  const state = ["open", "closed", "merged"].includes(stateRaw) ? stateRaw : undefined;
  const yearsParsed = Number.parseInt(String(req.query.years ?? ""), 10);
  const years = Number.isNaN(yearsParsed) ? undefined : yearsParsed;

  const iconsRaw = String(req.query.i ?? req.query.icons ?? "").trim();
  const icons = iconsRaw || undefined;
  const perlineParsed = Number.parseInt(String(req.query.perline ?? ""), 10);
  const perline = Number.isNaN(perlineParsed) ? undefined : perlineParsed;
  const labelsRaw = String(req.query.labels ?? "").trim().toLowerCase();
  const labels = labelsRaw ? !["0", "false", "no", "off"].includes(labelsRaw) : undefined;
  // top-lang can leave out repositories that skew the language mix. Names are
  // case-insensitive; owner/name is accepted too and compared by repo name.
  const excludeRaw = String(req.query.exclude ?? "").trim();
  const excludeRepos = excludeRaw
    ? [...new Set(excludeRaw.split(",")
      .map((name) => name.trim().replace(/^.*\//, "").toLowerCase())
      .filter(Boolean))]
    : undefined;

  // Colour scheme for themes that have one (editor): dark by default, light on request.
  const schemeRaw = String(req.query.scheme ?? "").trim().toLowerCase();
  const scheme = schemeRaw === "light" ? "light" : schemeRaw === "dark" ? "dark" : undefined;
  // Which IDE the editor theme imitates: VS Code by default, IntelliJ on request.
  const ideRaw = String(req.query.ide ?? "").trim().toLowerCase();
  const ide = ideRaw === "intellij" ? "intellij" : undefined;

  const safeTheme = THEMES[theme] ? theme : "mac";

  // The skills card is driven by the icon list, not a GitHub account.
  if (!user && renderType !== "skills") {
    sendErrorCard(res, { theme: safeTheme, user: "", type: renderType, message: "Query parameter 'user' is required.", scheme, ide });
    return;
  }

  if (!THEMES[theme]) {
    sendErrorCard(res, { theme: safeTheme, user, type: renderType, message: `Unknown theme: ${theme}. Use one of: ${Object.keys(THEMES).join(", ")}`, scheme, ide });
    return;
  }

  if (!getAvailableRenderTypes().includes(renderType)) {
    sendErrorCard(res, { theme: safeTheme, user, type: renderType, message: `Unknown render type: ${renderType}. Use one of: ${getAvailableRenderTypes().join(", ")}`, scheme, ide });
    return;
  }

  const options = {
    type: renderType,
    themeName: theme,
    githubId: user,
    topN,
    scale,
    color,
    cols,
    lines,
    state,
    repo,
    years,
    icons,
    perline,
    labels,
    excludeRepos,
    scheme,
    ide
  };

  const ttlSeconds = cacheSecondsFor(req.query.cache_seconds);

  try {
    // Keep TTL variants apart: the same SVG cached for a longer period must not
    // be served with a shorter Cache-Control header (or vice versa).
    const key = JSON.stringify({ ...options, cacheSeconds: ttlSeconds });
    const { value: svg, hit } = await svgCache.getOrCompute(
      key, () => generateSvg(options), ttlSeconds * 1000);
    res.set("Cache-Control", cacheControlFor(ttlSeconds));
    res.set("X-Cache", hit ? "HIT" : "MISS");
    res.type("image/svg+xml").send(svg);
  } catch (error) {
    const message = String(error?.message ?? error);
    sendErrorCard(res, { theme: safeTheme, user, type: renderType, message, scheme, ide });
  }
}

// Crawler files for the builder page. Registered before "/:type" so these paths
// don't render an error card. Vercel terminates TLS, so read x-forwarded-proto.
function originOf(req) {
  const proto = String(req.get("x-forwarded-proto") ?? req.protocol).split(",")[0].trim();
  return `${proto}://${req.get("host")}`;
}

app.get("/robots.txt", (req, res) => {
  res.set("Cache-Control", "public, max-age=86400");
  res.type("text/plain").send(`User-agent: *\nAllow: /\nSitemap: ${originOf(req)}/sitemap.xml\n`);
});

app.get("/sitemap.xml", (req, res) => {
  const origin = originOf(req);
  res.set("Cache-Control", "public, max-age=86400");
  res.type("application/xml").send(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${origin}/</loc></url>\n</urlset>\n`
  );
});

app.get(["/", "/svg"], async (req, res) => {
  // People opening the bare site in a browser get the URL builder, not an error card.
  if (req.path === "/" && !req.query.user && !req.query.repo) {
    if (BUILDER_HTML) {
      res.set("Cache-Control", "public, max-age=300, s-maxage=3600");
      res.type("html").send(BUILDER_HTML);
    } else {
      res.redirect(302, REPO_URL);
    }
    return;
  }
  await handleSvgRequest(req, res, "graph");
});

app.get(["/:type", "/svg/:type"], async (req, res) => {
  await handleSvgRequest(req, res);
});

// Local/dev: listen. Vercel: use the exported app as the serverless entrypoint.
if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`github-graph-ascii-js API listening on http://127.0.0.1:${PORT}`);
  });
}

export default app;
