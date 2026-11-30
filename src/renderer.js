import { generateAsciiAvatarSvg } from "./asciiAvatar.js";
import { generateContributorsSvg } from "./contributors.js";
import { generateDashboardSvg } from "./dashboard.js";
import { generateGitLogSvg } from "./gitLog.js";
import { generateGraphSvg } from "./graph.js";
import { generateLangHistorySvg } from "./langHistory.js";
import { generateNeofetchSvg } from "./neofetch.js";
import { generatePrIssueSvg } from "./prIssue.js";
import { generateRepoCardSvg } from "./repoCard.js";
import { generateSkillsSvg } from "./skillIcons.js";
import { generateStatsSvg } from "./stats.js";
import { generateStreakSvg } from "./streak.js";
import { generateTopLanguageSvg } from "./topLanguage.js";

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
      ide: input.ide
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
    ide: undefined
  };
}

export async function generateSvg(input, githubIdFallback) {
  const { type, themeName, githubId, topN, scale, color, cols, lines, repo, years, icons, perline, labels, excludeRepos, state, scheme, ide } = resolveGenerateOptions(input, githubIdFallback);
  const renderer = RENDERERS[type];

  if (!renderer) {
    throw new Error(`Unknown render type: ${type}. Use one of: ${getAvailableRenderTypes().join(", ")}`);
  }

  return renderer(themeName, githubId, { topN, scale, color, cols, lines, repo, years, icons, perline, labels, excludeRepos, state, scheme, ide });
}
