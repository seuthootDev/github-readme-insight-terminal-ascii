# Boot log theme Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add `theme=boot`, which draws every card (14 types + error) as a Linux console boot/log screen, then release 1.7.0 to GitHub and npm.

**Architecture:** Same pattern as `src/editor/*` and `src/win98/*`: a shared kit (`src/boot/kit.js`) plus one renderer per card (`src/boot/<card>.js`). Each card's `generate*Svg` branches on `isBoot(themeName)` right next to its existing `isEditor`/`isWin98` branch and passes the data it already fetched. The kit's `ANIM_CSS`/`STATIC_CSS` pair is registered in `renderer.js` `STATIC_RULES` so `animate=0` freezes boot cards too.

**Tech Stack:** Node ≥ 18 ESM, `node:test`, file snapshots (`test/helpers/snapshot.js`, recorded fixtures in `test/fixtures/github.json`).

**Spec:** `docs/superpowers/specs/2026-12-14-boot-theme-design.md`

## Global Constraints

- No new GitHub requests: a boot card calls exactly the fetchers the terminal card calls (fixtures replay by request key; an unrecorded request fails the test).
- Existing snapshots stay byte-identical (`npm test` with no `UPDATE_SNAPSHOTS`).
- No distro names/logos. OS string `<user> GNU/Linux 6.8`; kernel `6.8.0-<user>`.
- Palette: bg `#0c0c0c`, text `#c8c8c8`, dim `#6e6e6e`, bright `#ffffff`, ok `#3fd14f`, fail `#ff4d4d`, warn `#f5c542`, blue `#5fa8ff`, cyan `#4fd6d6`, magenta `#d67bff`.
- Font `'DejaVu Sans Mono', Consolas, Menlo, monospace`, 13px, line height 18, padding x 16 / y 18, card `rx=8`, no window chrome.
- Bars/sparklines/grids are `<rect>`s, never block glyphs.
- Animation: CSS only, class `bt-in` (opacity 0 → 1, staggered `animation-delay`), cursor class `bt-cur` blinks; reduced-motion and `animate=0` show the final frame.
- Truncate by terminal columns with the existing CJK/emoji-aware helper (the one `gitLog.js`/`prIssue.js` use since #49), suffix `…`.
- `scale` handled like editor cards (output size × scale, viewBox unchanged). `scheme`/`ide` ignored.
- Dates/times in UTC so snapshots are stable (`mock.timers` freezes `Date`).

## Review Focus

- Empty data (no commits, no PRs, zero streak, user with 0 repos/languages): every boot card must still render a sensible screen (e.g. `[ OK ] Finished git-log.service - 0 commits.`, streak `inactive (dead)`), not crash or leave an empty card. → tests in Tasks 3, 4, 5.
- Very long names (repo 60+ chars, CJK commit message, long login): truncated with `…`, nothing past the card's right edge. → Task 4 test.
- `animate=0`: the frozen SVG has no element left at opacity 0. → Task 1 test.
- `scale=2`: width/height doubled, viewBox unchanged. → Task 1 test.
- Unknown skill icons only (`icons=foo,bar`): skills card shows only `[FAILED]` lines. → Task 6 test.

---

### Task 1: Kit, theme registration, error card

**Files:**
- Create: `src/boot/kit.js`, `src/boot/errorCard.js`, `test/boot.test.js`
- Modify: `src/themes.js` (add `boot` entry + `isBoot`), `src/renderer.js` (`STATIC_RULES` gets `[BOOT_ANIM_CSS, BOOT_STATIC_CSS]`), `src/errorCard.js` (branch), `test/cards.test.js` (error case)

**Interfaces:**
- Produces (`src/boot/kit.js`):
  - `export const C` — the palette object above (`bg,text,dim,bright,ok,fail,warn,blue,cyan,magenta`).
  - `export const FS = 13, LH = 18, PADX = 16, PADY = 18, CW = 7.8` (column width in px).
  - Segment type: `[text: string, color?: string, bold?: boolean]`.
  - `ts(seconds: number): Seg` → `"[%12.6f] "` dim. `ok()/wait()/fail(): Seg[]` → `[  OK  ]`, `[ WAIT ]`, `[FAILED]` with `ok`/`warn`/`fail` colors.
  - `starting(unit: string, desc: string): Seg[]` → `"         Starting <unit bold> - <desc>..."`.
  - `prompt(cmd: string): Seg[]` → green `"$ "` + cmd.
  - `fitCols(text: string, cols: number): string` (wraps the existing column truncation helper).
  - `consoleCard({ lines, width, scale, title, label, cursor = false }): string` — `lines` items are `Seg[]` or `{ segs?: Seg[], gap?: number, h?: number, draw?: (y: number, delay: number) => string }`; returns the full SVG document (xml prolog, `<title>`, `<style>` with `ANIM_CSS`, bg rect, one `<text class="bt-in">` per line with staggered delay 0.08 s default, `draw` blocks for rect graphics, blinking cursor after the last line when `cursor`).
  - `export const ANIM_CSS`, `export const STATIC_CSS` (same shape as `src/editor/kit.js`).
- Produces (`src/themes.js`): `boot` entry with `kind: "boot"` and the terminal fields filled (like `editor`), `export function isBoot(themeName): boolean`.
- Produces (`src/boot/errorCard.js`): `renderBootError({ user, type, message, scale }): string`.

- [ ] **Step 1: Write failing tests in `test/boot.test.js`**
  - `isBoot("boot") === true`, `isBoot("mac") === false`.
  - `generateErrorSvg("boot", { user: "seuthootDev", type: "stats", message: "GitHub API rate limit exceeded." })` contains `Kernel panic - not syncing:` and `GitHub API rate limit exceeded` and `---[ end Kernel panic`.
  - `freezeAnimation(thatSvg)` contains `STATIC_CSS` of the boot kit.
  - `consoleCard({ lines: [[["x"]]], width: 400, scale: 2, title: "t", label: "l" })` has `width="800"` and `viewBox="0 0 400 `.
  - Add `["error-boot"]` snapshot test in `test/cards.test.js` next to the win98 error test.
- [ ] **Step 2: Run `node --test test/boot.test.js` — expect FAIL (module not found).**
- [ ] **Step 3: Implement kit, `isBoot`, `boot` theme entry, `STATIC_RULES` entry, `renderBootError`, branch in `generateErrorSvg` (before the win98 branch).** Error card lines: `ts(612.004213)` + `Kernel panic - not syncing: ` (fail, bold) + message (bright, bold, `fitCols` to the card); `CPU: 0 PID: 1 Comm: <type>-card Not tainted 6.8.0-<user>`; `Call Trace:`; ` <TASK>`; `  fetch_<type>+0x4f/0x120`; `  render_svg+0x1a/0x80`; ` </TASK>`; `---[ end Kernel panic - not syncing: retry later ]---` (fail). Width 720.
- [ ] **Step 4: Run `npm test` — boot tests PASS, all existing snapshots unchanged, `error-boot.svg` written.** Open the new snapshot in a browser and check it matches the mockup.
- [ ] **Step 5: Commit** `feat(boot): add the boot theme kit and kernel panic error card`

### Task 2: stats, top-lang, streak

**Files:** Create `src/boot/stats.js`, `src/boot/topLang.js`, `src/boot/streak.js`; Modify `src/stats.js`, `src/topLanguage.js`, `src/streak.js` (branch next to `isEditor`), `test/cards.test.js`, `test/boot.test.js`.

**Interfaces:**
- Consumes: kit from Task 1.
- Produces: `renderBootStats(data, { githubId, scale })`, `renderBootTopLang(langs, { githubId, scale, repoCount })`, `renderBootStreak(streakData, { githubId, scale })` — each takes exactly the object its card already passes to `renderEditor*` (read that call site for the shape).

- [ ] **Step 1: Tests.** Snapshot cases `stats-boot`, `top-lang-boot`, `streak-boot` in `CASES`. In `test/boot.test.js`: `renderBootStreak` with current streak 0 contains `inactive (dead)` and not `active (running)`; with streak 23 contains `up 23 days`.
- [ ] **Step 2: Run — FAIL.**
- [ ] **Step 3: Implement per the spec table rows (stats = dmesg + `Mounted /home/<user>.`; top-lang = `CPUi:` lines with rect bar 24 cols + dotted dim track + `%`, honours `topN`; streak = `Reached target`, `$ uptime`, `$ systemctl status streak` block). Branch in each `generate*Svg` before the editor branch.**
- [ ] **Step 4: Run `npm test` — PASS; review the three snapshots in a browser.**
- [ ] **Step 5: Commit** `feat(boot): stats, top-lang and streak cards`

### Task 3: graph and repo

**Files:** Create `src/boot/graph.js`, `src/boot/repo.js`; Modify `src/graph.js`, `src/repoCard.js`, tests.

**Interfaces:** `renderBootGraph({ contributions, total, firstSunday, today }, { githubId, scale })` (same input as `renderEditorGraph`); `renderBootRepo(repoData, { scale })` (same input the editor repo branch gets).

- [ ] **Step 1: Tests.** Snapshots `graph-boot`, `repo-boot`. Unit: graph SVG contains 53×7 = 371 day `<rect`s with class `bt-in` and a `<title>` tooltip per day like the terminal graph; level colors `#1a1f1a,#0e4429,#006d32,#26a641,#39d353`. Graph with all-zero contributions still renders `0 contributions` line.
- [ ] **Step 2: Run — FAIL.**
- [ ] **Step 3: Implement.** Graph: columns appear left→right (delay `+0.012 s` per week), cells 10×10 step 12, Mon/Wed/Fri labels 10px dim; footer `busiest day N (Mon D)`. Repo: `systemctl status` block from the spec, `Activity:` 52 bars 4px wide step 6, height `2 + weekCount * k` scaled to max 14px.
- [ ] **Step 4: `npm test` PASS; browser check.**
- [ ] **Step 5: Commit** `feat(boot): graph and repo cards`

### Task 4: git-log and pr-issue

**Files:** Create `src/boot/gitLog.js`, `src/boot/prIssue.js`; Modify `src/gitLog.js`, `src/prIssue.js`, tests.

**Interfaces:** `renderBootGitLog(commits, { githubId, scale, lines })`, `renderBootPrIssue(items, { githubId, scale, lines })` — same arrays the editor branches receive.

- [ ] **Step 1: Tests.** Snapshots `git-log-boot`, `pr-issue-boot`. Unit: an empty commit list gives `Finished git-log.service - 0 commits.`; a commit with a 70-char CJK message and an 60-char repo name produces no `<text>` whose column count exceeds the card's column budget (`Math.floor((width - 2*PADX) / CW)`), and contains `…`. pr-issue: merged → `  OK  `, open and draft → ` WAIT `, closed → `FAILED`.
- [ ] **Step 2: Run — FAIL.**
- [ ] **Step 3: Implement per spec rows; width 760 for both; message column takes the remaining columns after hash/repo/age.**
- [ ] **Step 4: `npm test` PASS; browser check.**
- [ ] **Step 5: Commit** `feat(boot): git-log and pr-issue cards`

### Task 5: htop and lang-history

**Files:** Create `src/boot/htop.js`, `src/boot/langHistory.js`; Modify `src/htop.js`, `src/langHistory.js`, tests.

**Interfaces:** `renderBootHtop(model, { githubId, scale })`, `renderBootLangHistory(model, { githubId, scale })` — the computed models the editor branches get (htop: repo rows + load average + uptime; lang-history: per-year shares + biggest shift).

- [ ] **Step 1: Tests.** Snapshots `htop-boot`, `htop-boot-exclude` (same options as `htop-mac-exclude`), `lang-history-boot`. Unit: htop SUB is `running` for a repo pushed ≤ 30 days before the frozen now, `idle` ≤ 365 days, `dead` older or archived.
- [ ] **Step 2: Run — FAIL.**
- [ ] **Step 3: Implement per spec rows. Unit name = repo name + `.repo`, `fitCols` to 28 cols.**
- [ ] **Step 4: `npm test` PASS; browser check.**
- [ ] **Step 5: Commit** `feat(boot): htop and lang-history cards`

### Task 6: neofetch, ascii, skills, contributors

**Files:** Create `src/boot/neofetch.js`, `src/boot/ascii.js`, `src/boot/skills.js`, `src/boot/contributors.js`; Modify `src/neofetch.js`, `src/asciiAvatar.js`, `src/skillIcons.js`, `src/contributors.js` (it currently ignores the theme: add the boot branch only, other themes unchanged), tests.

**Interfaces:** `renderBootNeofetch(fields, { githubId, scale, color })`, `renderBootAscii(art, { githubId, scale, color })`, `renderBootSkills(icons, missing, { scale })`, `renderBootContributors({ owner, name }, people, grids, { scale })` — inputs are what each card already computes for its other renderers.

- [ ] **Step 1: Tests.** Snapshots `neofetch-boot`, `ascii-boot`, `skills-boot` (same icons as `skills-mac`), `contributors-boot` (add to `test/contributors.test.js` with its fixtures). Unit: skills with `icons=foo,bar` → two `[FAILED] Loading module foo.ko: not found` lines and no `Loaded kernel module`.
- [ ] **Step 2: Run — FAIL.**
- [ ] **Step 3: Implement per spec rows. Skills draw each icon as a 13×13 brand-color tile (the icon's hex from the Simple Icons data) left of the line; contributors draw the avatar as a 14px circle using the grid's dominant color.**
- [ ] **Step 4: `npm test` PASS; browser check.**
- [ ] **Step 5: Commit** `feat(boot): neofetch, ascii, skills and contributors cards`

### Task 7: dashboard

**Files:** Create `src/boot/dashboard.js`; Modify `src/dashboard.js`, tests.

**Interfaces:** `renderBootDashboard(model, { githubId, scale })` — the dashboard model the editor branch gets (profile, stats, streak, 26-week contributions, languages) plus the 2 latest commits and 3 latest PR/issues **only if** the dashboard already fetches them; if it does not, drop those two blocks (no new requests — Global Constraint).

- [ ] **Step 1: Tests.** Snapshots `dashboard-boot`, `dashboard-boot-exclude` (same exclude as mac). Unit: ends with `<user> login: ` and a `bt-cur` rect.
- [ ] **Step 2: Run — FAIL.**
- [ ] **Step 3: Implement per spec row; `#<n>` in the kernel line = merged PR count if the model has it, else total contributions.**
- [ ] **Step 4: `npm test` PASS; browser check.**
- [ ] **Step 5: Commit** `feat(boot): dashboard card`

### Task 8: CLI, builder, README, package metadata

**Files:** Modify `src/cli.js` (help text lists `boot`), `src/builder.html` (theme radio `boot`, scheme picker hidden for it), `README.md` (theme list, `theme=boot` section with the dashboard + git-log examples, comparison table column, CLI table), `package.json` (description/keywords add "Linux boot log"), `images/` example SVGs for README via the existing `readme-cards` script/workflow.

- [ ] **Step 1: Test.** `test/cli.test.js`: `--theme boot --type stats` writes a file containing `Mounted /home/`.
- [ ] **Step 2: Run — FAIL only if the CLI rejects the theme; otherwise passes immediately (acceptable).**
- [ ] **Step 3: Update the four files.**
- [ ] **Step 4: `npm test` PASS; `npm run serve` and open `/svg/dashboard?user=seuthootDev&theme=boot` and the builder page; theme pick works.**
- [ ] **Step 5: Commit** `docs: document the boot theme`

### Task 9: Release 1.7.0

- [ ] **Step 1:** Push branch `feat/boot-theme`, open PR, wait for CI green, squash-merge to `main` (owner's repo, owner asked to release).
- [ ] **Step 2:** On `main`: bump `package.json` to `1.7.0`, commit `chore: release v1.7.0`, tag `v1.7.0`, push with tags.
- [ ] **Step 3:** `gh release create v1.7.0 --title "v1.7.0 — boot log theme"` with notes: boot theme + fixes #47, #49, #50, #51, #52, #54 since 1.6.0; mention npm was at 1.4.0 so 1.5/1.6 features ship to npm now.
- [ ] **Step 4:** `npm publish` (owner runs `! npm login` first if needed); verify `npm view github-readme-insight-terminal-ascii version` prints `1.7.0`.
