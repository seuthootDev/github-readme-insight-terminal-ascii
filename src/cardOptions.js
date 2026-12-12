import { normalizeUser, normalizeRepo, normalizeExcludedRepos } from "./constants.js";

// Turns URL query parameters (or CLI flags with the same names) into card options.
// Shared by the server and the CLI so both parse and clamp every option the same way;
// the renderers clamp the rest (lines, years, cols, perline, scale).
export function parseCardOptions(query = {}) {
  const repo = normalizeRepo(query.repo) || undefined;
  // The repo and contributors cards can take everything from repo=owner/name, so user becomes optional there.
  const user = normalizeUser(query.user) || (repo?.includes("/") ? repo.split("/")[0] : "");
  const topRaw = query.top;
  const topParsed = Number.parseInt(String(topRaw ?? ""), 10);
  const topN = Number.isNaN(topParsed) ? undefined : Math.min(12, Math.max(6, topParsed));
  const scaleRaw = query.scale;
  const scaleParsed = Number.parseFloat(String(scaleRaw ?? ""));
  const scale = Number.isFinite(scaleParsed) ? scaleParsed : undefined;
  const colorRaw = String(query.color ?? query.mode ?? "").trim().toLowerCase();
  const color = colorRaw
    ? ["1", "true", "yes", "on", "color"].includes(colorRaw)
    : undefined;
  const colsRaw = query.cols ?? query.size;
  const colsParsed = Number.parseInt(String(colsRaw ?? ""), 10);
  const cols = Number.isNaN(colsParsed) ? undefined : colsParsed;
  const linesParsed = Number.parseInt(String(query.lines ?? ""), 10);
  const lines = Number.isNaN(linesParsed) ? undefined : linesParsed;
  const stateRaw = String(query.state ?? "").trim().toLowerCase();
  const state = ["open", "closed", "merged"].includes(stateRaw) ? stateRaw : undefined;
  const yearsParsed = Number.parseInt(String(query.years ?? ""), 10);
  const years = Number.isNaN(yearsParsed) ? undefined : yearsParsed;

  const iconsRaw = String(query.i ?? query.icons ?? "").trim();
  const icons = iconsRaw || undefined;
  const perlineParsed = Number.parseInt(String(query.perline ?? ""), 10);
  const perline = Number.isNaN(perlineParsed) ? undefined : perlineParsed;
  const labelsRaw = String(query.labels ?? "").trim().toLowerCase();
  const labels = labelsRaw ? !["0", "false", "no", "off"].includes(labelsRaw) : undefined;
  // top-lang and git-log can leave out repositories. Names are
  // case-insensitive; owner/name is accepted too and compared by repo name.
  const excludeSet = normalizeExcludedRepos(query.exclude);
  const excludeRepos = excludeSet.size > 0 ? [...excludeSet] : undefined;

  // Colour scheme for themes that have one (editor): dark by default, light on request.
  const schemeRaw = String(query.scheme ?? "").trim().toLowerCase();
  const scheme = schemeRaw === "light" ? "light" : schemeRaw === "dark" ? "dark" : undefined;
  // Which IDE the editor theme imitates: VS Code by default, IntelliJ on request.
  const ideRaw = String(query.ide ?? "").trim().toLowerCase();
  const ide = ideRaw === "intellij" ? "intellij" : undefined;
  // animate=0 / false / off shows the final frame with no animation; anything else animates.
  const animateRaw = String(query.animate ?? "").trim().toLowerCase();
  const animate = ["0", "false", "off"].includes(animateRaw) ? false : undefined;

  return { user, repo, topN, scale, color, cols, lines, state, years, icons, perline, labels, excludeRepos, scheme, ide, animate };
}

// Everything generateSvg needs for one card request. Shared by the server and
// scripts/render-readme-cards.mjs so a README card renders exactly like its URL.
export function renderOptionsFromQuery(query = {}, type = "graph") {
  const { user, ...cardOptions } = parseCardOptions(query);
  const { topN, scale, color, cols, lines, state, repo, years, icons, perline, labels, excludeRepos, scheme, ide, animate } = cardOptions;
  const theme = String(query.theme ?? "mac").trim().toLowerCase() || "mac";
  return {
    type: String(type ?? "graph").trim().toLowerCase(),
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
    ide,
    animate
  };
}
