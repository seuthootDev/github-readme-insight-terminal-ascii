export const NUM_WEEKS = 52;
export const DAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

// Accept what people paste for a username: "@name", "github.com/name" or a full profile URL.
export function normalizeUser(input) {
  return String(input ?? "")
    .trim()
    .replace(/^(?:https?:\/\/)?github\.com\//i, "")
    .replace(/\/+$/, "")
    .replace(/^@/, "");
}

const EMPTY_EXCLUDED_REPOS = new Set();

// Accepts "repo1,repo2", an array, or owner/name entries; comparison is by repo name.
// Shared by the cards that take exclude= (top-lang, git-log).
export function normalizeExcludedRepos(input) {
  if (!input) return EMPTY_EXCLUDED_REPOS;
  const values = Array.isArray(input) ? input : String(input).split(",");
  const names = values
    .map((value) => String(value).trim().replace(/^.*\//, "").toLowerCase())
    .filter(Boolean);
  return names.length > 0 ? new Set(names) : EMPTY_EXCLUDED_REPOS;
}

export function levelFromCount(count) {
  if (count <= 0) return 0;
  if (count <= 3) return 1;
  if (count <= 6) return 2;
  return 3;
}

export function getGraphRange() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const jsDay = today.getDay();
  const lastSunday = new Date(today);
  lastSunday.setDate(today.getDate() - jsDay);

  const firstSunday = new Date(lastSunday);
  firstSunday.setDate(lastSunday.getDate() - (NUM_WEEKS - 1) * 7);

  return { firstSunday, lastSunday, today };
}

export function toIsoDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function addDays(date, days) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

export function buildMonthLine(firstSunday) {
  const monthChars = Array(NUM_WEEKS * 2).fill(" ");
  const lastDay = addDays(firstSunday, NUM_WEEKS * 7 - 1);

  let current = new Date(firstSunday.getFullYear(), firstSunday.getMonth(), 1);
  while (current < firstSunday) {
    current = new Date(current.getFullYear(), current.getMonth() + 1, 1);
  }

  let lastEnd = -2;
  while (current <= lastDay) {
    let column = Math.floor((current - firstSunday) / (1000 * 60 * 60 * 24 * 7));
    column = Math.max(0, Math.min(NUM_WEEKS - 1, column));

    let start = column * 2;
    if (start <= lastEnd) start = lastEnd + 1;

    const abbr = current.toLocaleString("en-US", { month: "short" });
    if (start + abbr.length <= monthChars.length) {
      for (let i = 0; i < abbr.length; i += 1) monthChars[start + i] = abbr[i];
      lastEnd = start + abbr.length - 1;
    }

    current = new Date(current.getFullYear(), current.getMonth() + 1, 1);
  }

  return monthChars.join("");
}

// Skip the typing/reveal animations and show a terminal card's final frame (SMIL typing
// clips are lifted via CSS). One string feeds both exports below so they can't drift apart.
const STATIC_RULES = `
    * { animation: none !important; }
    [clip-path] { clip-path: none !important; }
    [class*="line-"], .log-row, .list-row, .p0, .p1, .p2, .p3, .p4, .bar { opacity: 1 !important; }
    .typing-cursor { visibility: hidden !important; }
    .cursor { visibility: visible !important; opacity: 1 !important; }
`;

// Appended to every card's <style>: with "reduce motion" enabled, show the final frame right away.
export const REDUCED_MOTION_CSS = `
  @media (prefers-reduced-motion: reduce) {${STATIC_RULES}  }
  `;

// The same rules for every reader: the renderer inserts them when animate=0.
export const STATIC_CSS = STATIC_RULES;
