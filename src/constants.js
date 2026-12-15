export const NUM_WEEKS = 52;
export const DAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

// Accept what people paste for a username: "@name", "github.com/name" or a full profile URL.
export function normalizeUser(input) {
  return String(input ?? "")
    .trim()
    .replace(/^(?:https?:\/\/)?(?:www\.)?github\.com\//i, "")
    .split(/[?#]/, 1)[0]
    .split("/", 1)[0]
    .replace(/\/+$/, "")
    .replace(/^@/, "");
}

// Normalize before deriving the prompt user, including links to a branch or issue.
export function normalizeRepo(input) {
  return String(input ?? "")
    .trim()
    .replace(/^(?:https?:\/\/)?(?:www\.)?github\.com\//i, "")
    .split(/[?#]/, 1)[0]
    .split("/", 2).join("/")
    .replace(/\/+$/, "")
    .replace(/\.git$/, "");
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

// Terminal column width of a single code point: East Asian Wide/Fullwidth text and
// emoji occupy two columns; combining marks, ZWJ and variation selectors none.
function codePointColumns(codePoint) {
  if (
    codePoint === 0x200d ||
    (codePoint >= 0x0300 && codePoint <= 0x036f) ||
    (codePoint >= 0x1160 && codePoint <= 0x11ff) || // decomposed Hangul vowels / finals join the leading consonant
    (codePoint >= 0xfe00 && codePoint <= 0xfe0f)
  ) {
    return 0;
  }
  if (
    (codePoint >= 0x1100 && codePoint <= 0x115f) || // Hangul Jamo leading consonants
    (codePoint >= 0x2600 && codePoint <= 0x27bf) || // misc symbols / dingbats: counted wide on purpose (some, e.g. ✓, are narrow; overcounting is safer than overflowing)
    (codePoint >= 0x3000 && codePoint <= 0x303e) || // CJK punctuation
    (codePoint >= 0x3040 && codePoint <= 0x30ff) || // Hiragana + Katakana
    (codePoint >= 0x31f0 && codePoint <= 0x31ff) || // Katakana phonetic extensions
    (codePoint >= 0x3400 && codePoint <= 0x4dbf) || // CJK Extension A
    (codePoint >= 0x4e00 && codePoint <= 0x9fff) || // CJK Unified Ideographs
    (codePoint >= 0xa960 && codePoint <= 0xa97f) || // Hangul Jamo Extended-A
    (codePoint >= 0xac00 && codePoint <= 0xd7a3) || // Hangul Syllables
    (codePoint >= 0xd7b0 && codePoint <= 0xd7ff) || // Hangul Jamo Extended-B
    (codePoint >= 0xf900 && codePoint <= 0xfaff) || // CJK Compatibility Ideographs
    (codePoint >= 0xff00 && codePoint <= 0xff60) || // Fullwidth Forms
    (codePoint >= 0xffe0 && codePoint <= 0xffe6) || // Fullwidth Signs
    (codePoint >= 0x1b000 && codePoint <= 0x1b16f) || // Kana Supplement / Extended
    (codePoint >= 0x1f000 && codePoint <= 0x1f2ff) || // Mahjong, dominoes, enclosed
    (codePoint >= 0x1f300 && codePoint <= 0x1faff) || // emoji
    (codePoint >= 0x20000 && codePoint <= 0x2ebef) || // CJK Extensions B-F
    (codePoint >= 0x2f800 && codePoint <= 0x2fa1f) || // CJK Compatibility Supplement
    (codePoint >= 0x30000 && codePoint <= 0x323af) // CJK Extensions G-H
  ) {
    return 2;
  }
  return 1;
}

// Display width in terminal columns, counting code points rather than UTF-16 units.
export function columnWidth(text) {
  let width = 0;
  for (const char of String(text)) width += codePointColumns(char.codePointAt(0));
  return width;
}

// truncateFit that measures terminal columns, so wide glyphs are not counted as one.
// Pure ASCII keeps the exact truncateFit contract (including its max(1, max - 1) floor).
export function truncateColumns(text, maxColumns) {
  const value = String(text);
  let width = 0;
  let ascii = true;
  for (const char of value) {
    const codePoint = char.codePointAt(0);
    width += codePointColumns(codePoint);
    if (codePoint > 0x7f) ascii = false;
  }
  if (width <= maxColumns) return value;
  if (ascii) {
    return `${value.slice(0, Math.max(1, maxColumns - 1))}…`;
  }

  // Reserve one column for the ellipsis, then keep whole code points while they fit.
  const budget = Math.max(0, maxColumns - 1);
  let used = 0;
  let result = "";
  for (const char of value) {
    const charWidth = codePointColumns(char.codePointAt(0));
    if (used + charWidth > budget) break;
    used += charWidth;
    result += char;
  }
  return `${result}…`;
}

export function levelFromCount(count) {
  if (count <= 0) return 0;
  if (count <= 3) return 1;
  if (count <= 6) return 2;
  return 3;
}

// Hover text of one graph cell ("2026-01-02 (Fri) — 3 contributions"), shared by the graph themes.
export function dayTooltip(iso, dayLabel, count) {
  return count > 0
    ? `${iso} (${dayLabel}) — ${count} contribution${count === 1 ? "" : "s"}`
    : `${iso} (${dayLabel}) — No contributions`;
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
