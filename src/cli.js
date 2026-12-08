#!/usr/bin/env node
import fs from "node:fs/promises";
import path from "node:path";

import {
  DAY_LABELS,
  NUM_WEEKS,
  addDays,
  buildMonthLine,
  getGraphRange,
  levelFromCount,
  toIsoDate
} from "./constants.js";
import { fetchContributions, sumContributions } from "./githubContributions.js";
import { generateSvg, getAvailableRenderTypes } from "./renderer.js";
import { parseCardOptions } from "./cardOptions.js";
import { THEMES } from "./themes.js";

const DEFAULT_TYPE = "graph";

// Card options use the URL parameter names (see parseCardOptions); -i is short for --icons.
const VALUE_FLAGS = new Set([
  "user", "theme", "type", "output", "scheme", "ide",
  "repo", "top", "lines", "years", "icons", "perline", "cols", "scale", "state", "exclude", "labels", "animate"
]);

function parseArgs(argv) {
  const args = { theme: "mac", type: DEFAULT_TYPE, query: {} };
  for (let i = 2; i < argv.length; i += 1) {
    const token = argv[i];
    const name = token === "-i" ? "icons" : token.startsWith("--") ? token.slice(2) : null;
    if (token === "--help" || token === "-h") {
      args.help = true;
    } else if (name === "color") {
      // --color on its own turns colour on; --color 0 / --color false turns it off.
      const next = argv[i + 1];
      if (next !== undefined && !next.startsWith("-")) {
        args.query.color = next;
        i += 1;
      } else {
        args.query.color = "1";
      }
    } else if (VALUE_FLAGS.has(name)) {
      args.query[name] = argv[i + 1];
      i += 1;
    }
  }
  args.theme = String(args.query.theme ?? "mac").trim().toLowerCase() || "mac";
  args.type = String(args.query.type ?? DEFAULT_TYPE).trim().toLowerCase() || DEFAULT_TYPE;
  args.output = args.query.output;
  return args;
}

function printHelp() {
  console.log("GitHub README Insight Terminal ASCII: write any card as an SVG file (Node.js)");
  console.log("Usage: node src/cli.js --user YOUR_GITHUB_ID [--type graph] [--theme mac] [--output file.svg] [card options]");
  console.log("");
  console.log("  --type <name>          Card to write (default: graph)");
  console.log("  --theme <name>         Theme (default: mac)");
  console.log("  --scheme dark|light    Colour scheme (editor theme only)");
  console.log("  --ide vscode|intellij  IDE look (editor theme only)");
  console.log("  --output <file>        Output file (default: {theme}_style.svg for graph, {type}_{theme}.svg otherwise)");
  console.log("  --repo owner/name      repo / contributors card (makes --user optional)");
  console.log("  --top <6-12>           top-lang: languages shown");
  console.log("  --exclude a,b          top-lang / git-log / htop / neofetch / dashboard: repos to leave out");
  console.log("  --lines <3-15>         git-log / pr-issue / htop: rows");
  console.log("  --state <state>        pr-issue: open, closed or merged");
  console.log("  --years <3-10>         lang-history: years shown");
  console.log("  -i, --icons a,b,c      skills: icon names (makes --user optional)");
  console.log("  --perline <1-12>       skills: icons per row");
  console.log("  --labels 0             skills: hide the name under each icon");
  console.log("  --color                ascii / neofetch: colour output");
  console.log("  --cols <24-140>        ascii: width in characters");
  console.log("  --scale <0.05-3>       Size multiplier");
  console.log("  --animate 0            Show the final frame without animation");
  console.log("");
  console.log(`Types: ${getAvailableRenderTypes().join(", ")}`);
  console.log(`Themes: ${Object.keys(THEMES).join(", ")}`);
}

function hexToRgb(hex) {
  const normalized = hex.replace("#", "");
  const value = Number.parseInt(normalized, 16);
  return {
    r: (value >> 16) & 255,
    g: (value >> 8) & 255,
    b: value & 255
  };
}

function colorBlock(hex) {
  const { r, g, b } = hexToRgb(hex);
  return `\x1b[38;2;${r};${g};${b}m■\x1b[0m`;
}

function printGrid(contributions, palette) {
  const { firstSunday, today } = getGraphRange();
  const monthLine = buildMonthLine(firstSunday);

  console.log(`    ${monthLine}`);
  for (let row = 0; row < DAY_LABELS.length; row += 1) {
    let line = `${DAY_LABELS[row].padEnd(3)} `;
    for (let col = 0; col < NUM_WEEKS; col += 1) {
      const date = addDays(firstSunday, col * 7 + row);
      const count = date > today ? 0 : (contributions[toIsoDate(date)] ?? 0);
      const level = levelFromCount(count);
      line += `${colorBlock(palette.graph[level])} `;
    }
    console.log(line);
  }

  const total = sumContributions(contributions);
  const left = `${toIsoDate(firstSunday)} ~ ${toIsoDate(today)}`;
  const legend = `Less ${palette.graph.map(colorBlock).join(" ")} More`;
  console.log(`  ${left}`);
  console.log(`  ${total} contribution${total === 1 ? "" : "s"} in the last year  ${legend}`);
}

async function main() {
  const args = parseArgs(process.argv);

  if (args.help) {
    printHelp();
    return;
  }

  if (!getAvailableRenderTypes().includes(args.type)) {
    console.error(`Unknown type: ${args.type}`);
    console.error(`Use one of: ${getAvailableRenderTypes().join(", ")}`);
    process.exitCode = 1;
    return;
  }

  const { user, ...options } = parseCardOptions(args.query);
  // Like the server: skills needs no account, and repo/contributors can take the owner from --repo owner/name.
  if (!user && args.type !== "skills") {
    printHelp();
    process.exitCode = 1;
    return;
  }

  if (!THEMES[args.theme]) {
    console.error(`Unknown theme: ${args.theme}`);
    console.error(`Use one of: ${Object.keys(THEMES).join(", ")}`);
    process.exitCode = 1;
    return;
  }

  try {
    // The coloured terminal preview only exists for the contribution graph.
    if (args.type === "graph") {
      const contributions = await fetchContributions(user);
      printGrid(contributions, THEMES[args.theme].palette);
    }

    const svg = await generateSvg({ type: args.type, themeName: args.theme, githubId: user, ...options });
    // graph keeps its original file name so existing scripts keep working.
    const output = args.output ?? (args.type === "graph" ? `${args.theme}_style.svg` : `${args.type}_${args.theme}.svg`);
    await fs.writeFile(output, svg, "utf-8");

    console.log(`${args.type === "graph" ? "\n" : ""}Saved SVG: ${path.resolve(output)}`);
  } catch (error) {
    console.error(String(error?.message ?? error));
    process.exitCode = 1;
  }
}

main();
