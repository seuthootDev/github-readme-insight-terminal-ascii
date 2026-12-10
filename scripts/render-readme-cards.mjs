#!/usr/bin/env node
// Renders the README's example cards to static SVG files under images/readme/.
//
// The README used to load ~125 cards live from the Vercel deployment, so every README
// view (and every deploy, which empties the CDN cache) re-rendered them on Vercel's
// metered CPU. Now the README points at committed files, refreshed by the
// "README cards" workflow.
//
// - images/readme/cards.json maps each file to the card URL it was rendered from.
// - Any live card URL still used as an image in README.md (new examples included) is
//   added to that manifest and the README is pointed at the local file.
// - Every card in the manifest is then rendered again.
//
// Usage: GITHUB_TOKEN=... npm run readme:cards
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile, rm } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

import { generateSvg } from "../src/renderer.js";
import { renderOptionsFromQuery } from "../src/cardOptions.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const README = join(ROOT, "README.md");
const OUT_DIR = join(ROOT, "images", "readme");
const MANIFEST = join(OUT_DIR, "cards.json");
const SITE = "https://github-readme-insight-terminal-asci.vercel.app";

// A card URL used as an image: Markdown ![alt](URL) or <img src> / <source srcset>.
const SITE_RE = SITE.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const IMAGE_PATTERNS = [
  new RegExp(`(!\\[[^\\]]*\\]\\()(${SITE_RE}/[^)\\s]*)(\\))`, "g"),
  new RegExp(`(<(?:img|source)\\b[^>]*?\\b(?:src|srcset)=")(${SITE_RE}/[^"]*)(")`, "g")
];

export function cardFileName(url) {
  const { pathname, searchParams } = new URL(url);
  const type = pathname.replace(/^\/(svg\/?)?/, "") || "graph";
  const theme = searchParams.get("theme") || "mac";
  const hash = createHash("sha1").update(url).digest("hex").slice(0, 8);
  return `${type}-${theme}-${hash}.svg`.replace(/[^a-z0-9._-]/gi, "-");
}

export function requestFromUrl(url) {
  const { pathname, searchParams } = new URL(url);
  const type = pathname.replace(/^\/(svg\/?)?/, "") || "graph";
  return renderOptionsFromQuery(Object.fromEntries(searchParams), type);
}

// Returns the README with live card images pointed at local files, and the URLs found.
// Fenced code blocks and `inline code` are left alone: those are snippets to copy.
export function localizeReadme(readme, fileFor) {
  const found = [];
  const localize = (chunk) => {
    let text = chunk;
    for (const pattern of IMAGE_PATTERNS) {
      text = text.replace(pattern, (_, before, url, after) => {
        const decoded = url.replace(/&amp;/g, "&");
        found.push(decoded);
        return `${before}images/readme/${fileFor(decoded)}${after}`;
      });
    }
    return text;
  };
  const text = readme
    .split(/(^```[\s\S]*?^```[^\n]*$)/m)
    .map((part) => (part.startsWith("```") ? part : part.split(/(`[^`\n]*`)/).map((p) => (p.startsWith("`") ? p : localize(p))).join("")))
    .join("");
  return { text, found };
}

// Many cards share a user, so identical GitHub GETs are made once per run.
function memoizeFetch() {
  const realFetch = globalThis.fetch;
  const memo = new Map();
  globalThis.fetch = async (input, init = {}) => {
    const method = (init.method ?? "GET").toUpperCase();
    const url = typeof input === "string" ? input : input.url;
    if (method !== "GET") return realFetch(input, init);
    if (!memo.has(url)) {
      memo.set(url, realFetch(input, init).then(async (res) => ({
        status: res.status,
        statusText: res.statusText,
        headers: [...res.headers],
        body: Buffer.from(await res.arrayBuffer())
      })));
    }
    const saved = await memo.get(url);
    return new Response(saved.body, { status: saved.status, statusText: saved.statusText, headers: saved.headers });
  };
}

async function main() {
  const manifest = JSON.parse(await readFile(MANIFEST, "utf8").catch(() => "{}"));
  const urlToFile = new Map(Object.entries(manifest).map(([file, url]) => [url, file]));
  const fileFor = (url) => {
    if (!urlToFile.has(url)) urlToFile.set(url, cardFileName(url));
    return urlToFile.get(url);
  };

  const readme = await readFile(README, "utf8");
  const { text, found } = localizeReadme(readme, fileFor);
  if (found.length > 0) {
    await writeFile(README, text);
    console.log(`README: pointed ${found.length} live card image(s) at images/readme/`);
  }

  // Keep only cards the README still uses.
  const used = new Set([...text.matchAll(/images\/readme\/([^)"\s]+\.svg)/g)].map((m) => m[1]));
  const entries = [...urlToFile].filter(([, file]) => used.has(file)).sort((a, b) => a[1].localeCompare(b[1]));
  for (const file of Object.keys(manifest)) {
    if (!used.has(file)) await rm(join(OUT_DIR, file), { force: true });
  }

  await mkdir(OUT_DIR, { recursive: true });
  memoizeFetch();
  let failed = 0;
  for (const [url, file] of entries) {
    try {
      const svg = await generateSvg(requestFromUrl(url));
      await writeFile(join(OUT_DIR, file), svg);
    } catch (error) {
      // Keep the previous file rather than committing an error card.
      failed += 1;
      console.error(`failed: ${file} <- ${url}: ${error?.message ?? error}`);
    }
  }
  const nextManifest = Object.fromEntries(entries.map(([url, file]) => [file, url]));
  await writeFile(MANIFEST, `${JSON.stringify(nextManifest, null, 2)}\n`);
  console.log(`rendered ${entries.length - failed}/${entries.length} cards`);
  if (failed > 0) process.exitCode = 1;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  await main();
}
