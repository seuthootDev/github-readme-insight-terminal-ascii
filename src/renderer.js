import { generateAsciiAvatarSvg } from "./asciiAvatar.js";
import { generateContributorsSvg } from "./contributors.js";
import { generateDashboardSvg } from "./dashboard.js";
import { generateGitLogSvg } from "./gitLog.js";
import { generateGraphSvg } from "./graph.js";
import { generateHtopSvg } from "./htop.js";
import { generateLangHistorySvg } from "./langHistory.js";
import { generateNeofetchSvg } from "./neofetch.js";
import { generatePrIssueSvg } from "./prIssue.js";
import { generateRepoCardSvg } from "./repoCard.js";
import { generateSkillsSvg } from "./skillIcons.js";
import { generateStatsSvg } from "./stats.js";
import { generateStreakSvg } from "./streak.js";
import { generateTopLanguageSvg } from "./topLanguage.js";
import { REDUCED_MOTION_CSS, STATIC_CSS } from "./constants.js";
import { ANIM_CSS as WIN98_ANIM_CSS, STATIC_CSS as WIN98_STATIC_CSS } from "./win98/kit.js";
import { ANIM_CSS as EDITOR_ANIM_CSS, STATIC_CSS as EDITOR_STATIC_CSS } from "./editor/kit.js";
import { ANIM_CSS as BOOT_ANIM_CSS, STATIC_CSS as BOOT_STATIC_CSS } from "./boot/kit.js";

const DEFAULT_RENDER_TYPE = "graph";

const RENDERERS = {
  graph: generateGraphSvg,
  stats: generateStatsSvg,
  "top-lang": generateTopLanguageSvg,
  ascii: generateAsciiAvatarSvg,
  neofetch: generateNeofetchSvg,
  streak: generateStreakSvg,
  "git-log": generateGitLogSvg,
  "pr-issue": generatePrIssueSvg,
  dashboard: generateDashboardSvg,
  repo: generateRepoCardSvg,
  contributors: generateContributorsSvg,
  "lang-history": generateLangHistorySvg,
  htop: generateHtopSvg,
  skills: generateSkillsSvg
};

function normalizeRenderType(type) {
  return String(type ?? DEFAULT_RENDER_TYPE).trim().toLowerCase();
}

export function getAvailableRenderTypes() {
  return Object.keys(RENDERERS);
}

function resolveGenerateOptions(input, githubIdFallback) {
  if (typeof input === "object" && input !== null) {
    return {
      type: normalizeRenderType(input.type),
      themeName: input.themeName,
      githubId: input.githubId,
      topN: input.topN,
      scale: input.scale,
      color: input.color,
      cols: input.cols,
      lines: input.lines,
      repo: input.repo,
      years: input.years,
      icons: input.icons,
      perline: input.perline,
      labels: input.labels,
      excludeRepos: input.excludeRepos ?? input.exclude,
      state: input.state,
      scheme: input.scheme,
      ide: input.ide,
      animate: input.animate
    };
  }

  return {
    type: DEFAULT_RENDER_TYPE,
    themeName: input,
    githubId: githubIdFallback,
    topN: undefined,
    scale: undefined,
    color: undefined,
    cols: undefined,
    lines: undefined,
    repo: undefined,
    years: undefined,
    icons: undefined,
    perline: undefined,
    labels: undefined,
    excludeRepos: undefined,
    state: undefined,
    scheme: undefined,
    ide: undefined,
    animate: undefined
  };
}

// Each card family carries its own reduced-motion block; with animate=0 its rules apply
// to every reader. Matching on the block (not the theme) picks the right rules for any card.
const STATIC_RULES = [
  [REDUCED_MOTION_CSS, STATIC_CSS],
  [WIN98_ANIM_CSS, WIN98_STATIC_CSS],
  [EDITOR_ANIM_CSS, EDITOR_STATIC_CSS],
  [BOOT_ANIM_CSS, BOOT_STATIC_CSS]
];

// Shows the card's final frame by inserting the static rules before the first </style>.
export function freezeAnimation(svg) {
  const css = STATIC_RULES.filter(([marker]) => svg.includes(marker)).map(([, rules]) => rules).join("");
  const at = svg.indexOf("</style>");
  if (!css || at === -1) return svg;
  return svg.slice(0, at) + css + svg.slice(at);
}

export async function generateSvg(input, githubIdFallback) {
  const { type, themeName, githubId, topN, scale, color, cols, lines, repo, years, icons, perline, labels, excludeRepos, state, scheme, ide, animate } = resolveGenerateOptions(input, githubIdFallback);
  const renderer = RENDERERS[type];

  if (!renderer) {
    throw new Error(`Unknown render type: ${type}. Use one of: ${getAvailableRenderTypes().join(", ")}`);
  }

  const svg = await renderer(themeName, githubId, { topN, scale, color, cols, lines, repo, years, icons, perline, labels, excludeRepos, state, scheme, ide });
  return animate === false ? freezeAnimation(svg) : svg;
}
