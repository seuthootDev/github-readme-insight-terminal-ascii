# Boot log theme (`theme=boot`) — design

## Why
The owner wants a theme people share when they see it in a README. A "system" look won over an
airport departure board, a BIOS setup screen, a monitoring dashboard and a blue screen: every
developer has watched a Linux boot scroll by, the line-by-line reveal is eye-catching in a README,
and time-ordered data (commits, PRs) reads naturally as a log. It also fits the repo's terminal/ASCII
identity better than the window themes.

Mockups reviewed and approved on 2026-12-14 (scratch generator `cards.mjs`, one SVG per card).

## Goal
`theme=boot` works for **all 14 card types plus the error card**. Each card becomes the Linux console
screen that matches its data, so every card is an "oh, that screen!" moment, while one shared kit
(black console, monospace, `[  OK  ]` / `[ WAIT ]` / `[FAILED]` status tags, dim `[  0.104221]`
kernel timestamps) keeps the set looking like one theme.

### Non-goals
- No new data or GitHub requests. A boot card makes exactly the same fetches as the terminal card.
- No distro logos or trademarks (no Tux, Ubuntu, Debian, Red Hat names/art). The "OS" is
  `<user> GNU/Linux 6.8`, the kernel string is `6.8.0-<user>`.
- No embedded fonts; system monospace stack (`'DejaVu Sans Mono', Consolas, Menlo, monospace`).
- No light scheme in this version (a console is black). `scheme=` is ignored for `boot`.
- Existing themes' output must not change (existing snapshots stay byte-identical).

### Anti-goals (fails even if it "works")
- Looking like the existing `ubuntu`/`mac` terminal cards with different text. The console has no
  window chrome, no title bar, no traffic lights: just a black rounded rectangle.
- Text overflowing the card, overlapping, or clipped. Long names/messages are truncated with `…`
  by terminal column width (reuse the CJK/emoji-aware width helper from #49).
- Animation that leaves the card blank or half-drawn in a static renderer, or under
  `prefers-reduced-motion: reduce` (every line must be fully visible then).

## Look (shared kit, `src/boot/kit.js`)
- Palette: bg `#0c0c0c`, text `#c8c8c8`, dim `#6e6e6e`, bright `#ffffff`, ok `#3fd14f`,
  fail `#ff4d4d`, warn `#f5c542`, accent blue `#5fa8ff`, cyan `#4fd6d6`, magenta `#d67bff`.
  Language colors use the repo's existing language palette where one exists.
- Type: 13px monospace, 18px line height, 16px side padding, 18px top/bottom padding, `rx=8`.
- Helpers: `ts(seconds)` dim timestamp, `ok()/wait()/fail()` status tags, `starting(unit, desc)`,
  `prompt(cmd)` (green `$ `), `line(segments)`, `cursor()` (blinking block after the last line).
- Bars and sparklines are drawn with `<rect>`s, not block glyphs (glyph metrics vary by font).
  Bar tracks are a dim dotted run.
- Motion: one-shot, CSS only. Each line goes from opacity 0 to 1 at a staggered delay
  (~80 ms per line, longer gaps before each "Starting …" block). Grids/bars appear column by column.
  The login cursor blinks after the last line. `@media (prefers-reduced-motion: reduce)` shows
  everything immediately. `animate=0` renders the final frame with no animation CSS at all.
- Size: width per card in the same range as the terminal version (720–800), height from the line
  count. Respect `scale` like the other cards.

## Per-card screens

| type | Screen | Content mapping |
|---|---|---|
| dashboard | Full boot | kernel line (`#<merged PRs>`), command line with `user=… theme=boot`, `CPU0:` top 3 languages %, `Memory:` repos/stars/merged PRs, `contrib:` 26-week bar sparkline + yearly total, `git-log.service` with 2 commits, `pr-issue.service` with 3 PRs/issues, `Reached target streak.target - N-day contribution streak.`, blank, `<user> GNU/Linux 6.8 tty1`, `<user> login:` + cursor |
| graph | Disk scan | `contrib: scanning 365 days in 53 blocks...`, 53×7 calendar of squares (GitHub green ramp on a near-black level 0, Mon/Wed/Fri labels, keep hover tooltips like the terminal graph), revealed column by column; `contrib: N contributions, busiest day X (date), 0 bad blocks`, `[ OK ] Finished contrib-scan.service.` |
| stats | `dmesg` hardware detect | `DMI: GitHub <user>/Profile, BIOS joined <date>`, then one timestamped line each for stars, PRs (merged / opened), issues, yearly contributions, followers/following; `[ OK ] Mounted /home/<user>.` |
| top-lang | SMP bring-up | `smpboot: detecting languages over N repos`, one `CPUi: <Lang> [bar····] xx.x%` line per language (honours `top=`), `smp: Brought up 1 node, N languages` |
| streak | `uptime` + unit status | `[ OK ] Reached target streak.target`, `$ uptime` → `up N days, longest M days, T contributions`, `$ systemctl status streak` → `● streak.service`, `Active: active (running) since <start>; <ago>` (or `inactive (dead)` when the streak is 0, in dim/red), `Longest: M days (from – to)`, `Today: k contributions` |
| git-log | Services starting | `Starting git-log.service - Recent commits...`, one `[ OK ] Started commit <hash> <message> <repo> <age>` per commit (honours `lines=`, `exclude=`), `[ OK ] Finished git-log.service - N commits.` |
| pr-issue | Unit results | `Starting pr-issue.service - Pull requests & issues...`, one line per item: merged → `[  OK  ]`, open/draft → `[ WAIT ]`, closed unmerged → `[FAILED]`; columns kind, number, state, title, repo |
| repo | `systemctl status <repo>` | `● <name>.service - <description>`, Loaded (URL; public/private), Active since created date, Language/License/Branch/Release, Stars/Forks/Watchers/Open issues, Topics, `Activity:` 52-week bars, last journal line = latest release or push |
| htop | `systemctl list-units --type=repo` | header row UNIT LOAD ACTIVE SUB ★ DESCRIPTION; repos in the htop card's order; SUB = running (pushed ≤ 30 days), idle (≤ 1 year), dead (older or archived) with matching dot color; footer with load average (commits/day) and uptime (account age) — the same numbers the htop card computes |
| lang-history | `journalctl --list-boots` | one row per year (IDX −N…0), top and second language with %, stacked share bar; `Biggest shift:` line from the card's existing computation |
| ascii | initramfs splash | `Loading initial ramdisk for <user> ...`, the avatar art the card already computes (keeps `color=1`), `fb0: WxH ASCII framebuffer, avatar ready` |
| neofetch | Login + motd | `<user> login: <user>`, `Password:`, `Last login: … from github.com`, `Welcome to <user> GNU/Linux 6.8 (GitHub)`, `* Name / Repositories / Followers / Stars / Contributions / Languages` from the neofetch fields, an open-PR count line, prompt `<user>@github:~$` + cursor |
| skills | `modprobe` | `$ modprobe -a <ids>`, one `[ OK ] Loaded kernel module <name>.ko` per icon with the icon drawn small (reuse the skills pixel art at 1 row height or a brand-color tile), unknown icons as `[FAILED] Loading module <name>.ko: not found` |
| contributors | `loginctl list-users` | header UID USER COMMITS, one row per contributor with the round avatar (reuse what the contributors card computes, small), UID 1000+i, commit count, log-scaled bar; `N users listed.` |
| error | Kernel panic | `Kernel panic - not syncing: <short error>`, CPU/Comm line, short fake call trace naming the failing step, `---[ end Kernel panic - not syncing: <hint> ]---` |

## Wiring
- `src/themes.js`: add `boot: { kind: "boot", … }` and `isBootTheme()`, like `win98`/`editor`.
- `src/boot/<card>.js` per card + `src/boot/kit.js`; the card renderers branch to them the same way
  they branch to `src/win98/*` and `src/editor/*`. `renderer.js` gets the boot animation/static CSS.
- CLI `--theme boot`, builder page theme picker, README theme list/table, package description and
  keywords.
- Tests: one snapshot per card for `boot` (animated and `animate=0`), a reduced-motion check, a
  truncation test with a long repo name and CJK message, and the existing snapshots unchanged.

## Release
Ship as a minor release (`1.7.0`): the boot theme plus the fixes merged since `1.6.0` (#47, #49,
#50, #51, #52, #54). Bump `package.json`, `chore: release v1.7.0` commit, tag, GitHub release
notes, `npm publish`, refresh README example cards.

## Left to the builder
Exact column widths, truncation lengths and per-line delays; which fake call-trace frames each error
kind shows; dashboard line counts if the content needs to fit a fixed height.
