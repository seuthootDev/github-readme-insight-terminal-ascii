# GitHub README Insight Terminal ASCII

[![npm version](https://terminal-shields.vercel.app/npm/v/github-readme-insight-terminal-ascii?theme=cyan)](https://www.npmjs.com/package/github-readme-insight-terminal-ascii)
[![Stars](https://terminal-shields.vercel.app/github/stars/seuthootDev/github-readme-insight-terminal-ascii?theme=amber&blink=1)](https://github.com/seuthootDev/github-readme-insight-terminal-ascii/stargazers)
[![License](https://terminal-shields.vercel.app/github/license/seuthootDev/github-readme-insight-terminal-ascii?theme=green)](LICENSE)
[![Live demo](https://terminal-shields.vercel.app/website?url=https://github-readme-insight-terminal-asci.vercel.app&theme=cyan)](https://github-readme-insight-terminal-asci.vercel.app/)
[![Last commit](https://terminal-shields.vercel.app/github/last-commit/seuthootDev/github-readme-insight-terminal-ascii?theme=green)](https://github.com/seuthootDev/github-readme-insight-terminal-ascii/commits/main)

A tool to generate **terminal-style ASCII SVGs** from your GitHub profile data.  
Like [github-readme-stats](https://github.com/anuraghazra/github-readme-stats), you can embed it in your README or GitHub profile with a single URL.

> **Card builder:** open **[github-readme-insight-terminal-asci.vercel.app](https://github-readme-insight-terminal-asci.vercel.app/)**, pick a card and theme, preview it live and copy the Markdown.

- **Themes**: macOS Terminal / Windows PowerShell / Ubuntu GNOME / Windows 98 / Windows XP / Code editor (dark or light)
- **Types**: contribution graph · stats · top languages · streak · git log · PRs & issues · repo · language history · htop · ASCII avatar · GitHub neofetch · dashboard · skill icons
- **CLI**: Run locally to print the graph and save SVG
- **API**: `GET /svg?user=USER&theme=...` (default graph) or `GET /svg/:type?user=USER&theme=...`
- **Tooltip**: Hover contribution cells to see date and count

**theme=mac** — macOS Terminal (zsh)

[![mac](https://github-readme-insight-terminal-asci.vercel.app/svg?user=torvalds&theme=mac&scale=0.6)](https://github-readme-insight-terminal-asci.vercel.app/)

**theme=windows** — Windows PowerShell

[![windows](https://github-readme-insight-terminal-asci.vercel.app/svg?user=torvalds&theme=windows&scale=0.6)](https://github-readme-insight-terminal-asci.vercel.app/)

**theme=ubuntu** — Ubuntu GNOME Terminal

[![ubuntu](https://github-readme-insight-terminal-asci.vercel.app/svg?user=torvalds&theme=ubuntu&scale=0.6)](https://github-readme-insight-terminal-asci.vercel.app/)

**theme=win98** — Windows 98. Not a terminal: every card turns into the classic program window that fits it (Disk Defragmenter for the graph, a Properties dialog for stats, Explorer for git log, an inbox for PRs & issues, Paint for the ASCII avatar, a full desktop for the dashboard…)

[![win98 graph](https://github-readme-insight-terminal-asci.vercel.app/svg?user=torvalds&theme=win98&scale=0.6)](https://github-readme-insight-terminal-asci.vercel.app/)
[![win98 stats](https://github-readme-insight-terminal-asci.vercel.app/svg/stats?user=torvalds&theme=win98&scale=0.6)](https://github-readme-insight-terminal-asci.vercel.app/)

**theme=editor** — a code editor window. Each card becomes an editor screen: an extension page for stats, a heatmap file for the graph, the source control graph for git log, a paused debugger for the streak, a notebook for language history… Pick the colors with `scheme=dark` (default) or `scheme=light`.

[![editor graph](https://github-readme-insight-terminal-asci.vercel.app/svg?user=torvalds&theme=editor&scale=0.6)](https://github-readme-insight-terminal-asci.vercel.app/)
[![editor stats light](https://github-readme-insight-terminal-asci.vercel.app/svg/stats?user=torvalds&theme=editor&scheme=light&scale=0.6)](https://github-readme-insight-terminal-asci.vercel.app/)

Add `ide=intellij` to draw the same cards as an IntelliJ-style IDE instead of VS Code: Settings › Plugins for stats, the Git tool window for git log, the Debug tool window for the streak…

[![editor intellij stats](https://github-readme-insight-terminal-asci.vercel.app/svg/stats?user=torvalds&theme=editor&ide=intellij&scale=0.6)](https://github-readme-insight-terminal-asci.vercel.app/)

**Skills** — tech-stack icons as pixel-art ASCII, like [skillicons.dev](https://skillicons.dev) but in a terminal. No GitHub account needed: list the icons with `i=`

[![mac skills](https://github-readme-insight-terminal-asci.vercel.app/svg/skills?i=js,ts,react,nodejs,python,go,rust,docker&theme=mac&perline=8&scale=0.6)](https://github-readme-insight-terminal-asci.vercel.app/)
[![windows skills](https://github-readme-insight-terminal-asci.vercel.app/svg/skills?i=java,spring,kotlin,mysql,redis,git&theme=windows&scale=0.6)](https://github-readme-insight-terminal-asci.vercel.app/)
[![ubuntu skills](https://github-readme-insight-terminal-asci.vercel.app/svg/skills?i=linux,ubuntu,vim,bash,nginx,k8s&theme=ubuntu&scale=0.6)](https://github-readme-insight-terminal-asci.vercel.app/)

**Dashboard** — tmux-style split panes: profile, stats, streak, 26-week graph and languages in one window

[![mac dashboard](https://github-readme-insight-terminal-asci.vercel.app/svg/dashboard?user=torvalds&theme=mac&scale=0.6)](https://github-readme-insight-terminal-asci.vercel.app/)
[![windows dashboard](https://github-readme-insight-terminal-asci.vercel.app/svg/dashboard?user=torvalds&theme=windows&scale=0.6)](https://github-readme-insight-terminal-asci.vercel.app/)
[![ubuntu dashboard](https://github-readme-insight-terminal-asci.vercel.app/svg/dashboard?user=torvalds&theme=ubuntu&scale=0.6)](https://github-readme-insight-terminal-asci.vercel.app/)

**Git log** — recent commits as `git log --oneline --graph`

[![mac git log](https://github-readme-insight-terminal-asci.vercel.app/svg/git-log?user=sindresorhus&theme=mac&scale=0.6)](https://github-readme-insight-terminal-asci.vercel.app/)
[![windows git log](https://github-readme-insight-terminal-asci.vercel.app/svg/git-log?user=sindresorhus&theme=windows&scale=0.6)](https://github-readme-insight-terminal-asci.vercel.app/)
[![ubuntu git log](https://github-readme-insight-terminal-asci.vercel.app/svg/git-log?user=sindresorhus&theme=ubuntu&scale=0.6)](https://github-readme-insight-terminal-asci.vercel.app/)

**ASCII avatar** (mono / color)

[![mac ascii mono](https://github-readme-insight-terminal-asci.vercel.app/svg/ascii?user=torvalds&theme=mac&scale=0.15)](https://github-readme-insight-terminal-asci.vercel.app/)
[![mac ascii color](https://github-readme-insight-terminal-asci.vercel.app/svg/ascii?user=torvalds&theme=mac&color=1&scale=0.15)](https://github-readme-insight-terminal-asci.vercel.app/)

**GitHub neofetch** — Octocat ASCII + profile fields (Repos, Stars, Contributions, …)

[![mac neofetch](https://github-readme-insight-terminal-asci.vercel.app/svg/neofetch?user=torvalds&theme=mac&color=1&scale=0.6)](https://github-readme-insight-terminal-asci.vercel.app/)
[![windows neofetch](https://github-readme-insight-terminal-asci.vercel.app/svg/neofetch?user=torvalds&theme=windows&color=1&scale=0.6)](https://github-readme-insight-terminal-asci.vercel.app/)
[![ubuntu neofetch](https://github-readme-insight-terminal-asci.vercel.app/svg/neofetch?user=torvalds&theme=ubuntu&color=1&scale=0.6)](https://github-readme-insight-terminal-asci.vercel.app/)

**PRs & issues** — recent pull requests and issues as `gh search issues --include-prs`

[![mac pr-issue](https://github-readme-insight-terminal-asci.vercel.app/svg/pr-issue?user=sindresorhus&theme=mac&scale=0.6)](https://github-readme-insight-terminal-asci.vercel.app/)
[![windows pr-issue](https://github-readme-insight-terminal-asci.vercel.app/svg/pr-issue?user=sindresorhus&theme=windows&scale=0.6)](https://github-readme-insight-terminal-asci.vercel.app/)
[![ubuntu pr-issue](https://github-readme-insight-terminal-asci.vercel.app/svg/pr-issue?user=sindresorhus&theme=ubuntu&scale=0.6)](https://github-readme-insight-terminal-asci.vercel.app/)

**Repo** — a single repository as `gh repo view`: stars, forks, language, license, latest release, topics and 52-week commit activity

[![mac repo](https://github-readme-insight-terminal-asci.vercel.app/svg/repo?repo=sindresorhus/got&theme=mac&scale=0.6)](https://github-readme-insight-terminal-asci.vercel.app/)
[![windows repo](https://github-readme-insight-terminal-asci.vercel.app/svg/repo?repo=sindresorhus/got&theme=windows&scale=0.6)](https://github-readme-insight-terminal-asci.vercel.app/)
[![ubuntu repo](https://github-readme-insight-terminal-asci.vercel.app/svg/repo?repo=sindresorhus/got&theme=ubuntu&scale=0.6)](https://github-readme-insight-terminal-asci.vercel.app/)

**Language history** — share of commits by language, year by year

[![mac lang-history](https://github-readme-insight-terminal-asci.vercel.app/svg/lang-history?user=mitchellh&theme=mac&scale=0.6)](https://github-readme-insight-terminal-asci.vercel.app/)
[![windows lang-history](https://github-readme-insight-terminal-asci.vercel.app/svg/lang-history?user=mitchellh&theme=windows&scale=0.6)](https://github-readme-insight-terminal-asci.vercel.app/)
[![ubuntu lang-history](https://github-readme-insight-terminal-asci.vercel.app/svg/lang-history?user=mitchellh&theme=ubuntu&scale=0.6)](https://github-readme-insight-terminal-asci.vercel.app/)

**htop** — your repositories as running processes: language mix as CPU meters, recent activity as CPU%, stars as MEM%

[![mac htop](https://github-readme-insight-terminal-asci.vercel.app/svg/htop?user=torvalds&theme=mac&scale=0.6)](https://github-readme-insight-terminal-asci.vercel.app/)
[![win98 htop](https://github-readme-insight-terminal-asci.vercel.app/svg/htop?user=torvalds&theme=win98&scale=0.6)](https://github-readme-insight-terminal-asci.vercel.app/)
[![editor htop](https://github-readme-insight-terminal-asci.vercel.app/svg/htop?user=torvalds&theme=editor&scale=0.6)](https://github-readme-insight-terminal-asci.vercel.app/)

**Stats**

[![mac stats](https://github-readme-insight-terminal-asci.vercel.app/svg/stats?user=torvalds&theme=mac&scale=0.6)](https://github-readme-insight-terminal-asci.vercel.app/)
[![windows stats](https://github-readme-insight-terminal-asci.vercel.app/svg/stats?user=torvalds&theme=windows&scale=0.6)](https://github-readme-insight-terminal-asci.vercel.app/)
[![ubuntu stats](https://github-readme-insight-terminal-asci.vercel.app/svg/stats?user=torvalds&theme=ubuntu&scale=0.6)](https://github-readme-insight-terminal-asci.vercel.app/)

**Streak** — current / longest contribution streak

[![mac streak](https://github-readme-insight-terminal-asci.vercel.app/svg/streak?user=torvalds&theme=mac&scale=0.6)](https://github-readme-insight-terminal-asci.vercel.app/)
[![windows streak](https://github-readme-insight-terminal-asci.vercel.app/svg/streak?user=torvalds&theme=windows&scale=0.6)](https://github-readme-insight-terminal-asci.vercel.app/)
[![ubuntu streak](https://github-readme-insight-terminal-asci.vercel.app/svg/streak?user=torvalds&theme=ubuntu&scale=0.6)](https://github-readme-insight-terminal-asci.vercel.app/)

**Top languages**

[![mac top language](https://github-readme-insight-terminal-asci.vercel.app/svg/top-lang?user=torvalds&theme=mac&top=8&scale=0.6)](https://github-readme-insight-terminal-asci.vercel.app/)
[![windows top language](https://github-readme-insight-terminal-asci.vercel.app/svg/top-lang?user=torvalds&theme=windows&top=8&scale=0.6)](https://github-readme-insight-terminal-asci.vercel.app/)
[![ubuntu top language](https://github-readme-insight-terminal-asci.vercel.app/svg/top-lang?user=torvalds&theme=ubuntu&top=8&scale=0.6)](https://github-readme-insight-terminal-asci.vercel.app/)

---

## Introduction

Pass a GitHub username to fetch profile data and render a terminal-style SVG in Node.js.

| Type | What it shows |
|------|----------------|
| `graph` | Contribution calendar (hover tooltips) |
| `stats` | Stars, PRs, issues, yearly contributions |
| `top-lang` | Most used languages |
| `streak` | Current streak, longest streak, and total contributions |
| `git-log` | Recent commits (hash, repo, message, relative time) in `git log --oneline` style |
| `pr-issue` | Recent public PRs and issues (state, repo, number, title, last update) in `gh search issues` style |
| `contributors` | A repository’s contributors (up to 30) as round ASCII avatars with commit counts, in `git shortlog -sn` style. One terminal design for every theme |
| `repo` | One repository in `gh repo view` style: stars, forks, watchers, language, license, branch, latest release, topics and 52-week commit activity |
| `htop` | Your repositories as `htop` processes: language meters, tasks, load average and uptime on top, repos sorted by recent activity below. See [htop card](#htop-card) for what each column means |
| `lang-history` | Share of commits by language for each of the last N years, with the top two languages and the biggest shift (needs `GITHUB_TOKEN`) |
| `dashboard` | tmux-style split screen with profile, stats, streak, a 26-week contribution graph and languages, drawn on a character grid with ASCII-art icons |
| `ascii` | Profile photo as ASCII art |
| `neofetch` | GitHub “neofetch” card — Octocat ASCII + fields like Name, Repos, Followers, Stars, Contributions, Languages |
| `skills` | Tech-stack icons (3,400+ from [Simple Icons](https://simpleicons.org)) as pixel-art ASCII — takes an icon list, not a username |

Icon names for `skills` are [Simple Icons](https://simpleicons.org) slugs (`nextdotjs`, `postgresql`, …) or the title as shown there (`Next.js`, `PostgreSQL`). Short skillicons-style ids also work: `js`, `ts`, `py`, `java`, `cpp`, `cs`, `go`, `rs`, `kt`, `node`, `vue`, `next`, `tailwind`, `k8s`, `aws`, `azure`, `gcp`, `postgres`, `mongo`, `vscode`, `bash`, and more. Unknown names are listed in a `not found` line instead of failing the whole card. A few brands that Simple Icons no longer ships (C#, AWS, Azure, VS Code, Windows, Slack) are drawn as letter tiles.

A **streak** is how many days in a row you've had at least one contribution — like a Duolingo streak, but for commits. `streak` shows your current streak (counting from today, or yesterday if today has no contributions yet), your longest streak ever, and total contributions, all computed from the last year of contribution data.

Each theme has its own color palette shared by every card: `mac` = One Dark with GitHub green, `windows` = PowerShell Campbell with blue, `ubuntu` = Tango with Ubuntu orange/aubergine. The contribution graph, PR/issue states, git log, and accent strips all follow it. `win98` is different: instead of a terminal, each card is drawn as the classic Windows 98 program window that fits it (grey bevels, navy title bars, Tahoma), and the graph uses a blue Disk Defragmenter ramp. `winxp` draws the same windows with the Windows XP (Luna) look. `editor` draws each card as a code editor screen in a dark or light color scheme, chosen with `scheme=dark|light`; `ide=intellij` draws them as an IntelliJ-style IDE.

---

## Local Usage

### CLI

Writes any card as an SVG file. For the contribution graph (the default `--type`) it also prints the graph in your terminal.

```bash
npm install
npm run cli -- --user YOUR_GITHUB_ID --theme mac
```

| Option | Required | Description |
|--------|----------|-------------|
| `--user` | ✅ (optional for `skills`, and for `repo` / `contributors` with `--repo owner/name`) | GitHub username |
| `--type` | ❌ (default: `graph`) | `graph` / `stats` / `top-lang` / `streak` / `git-log` / `pr-issue` / `dashboard` / `repo` / `contributors` / `lang-history` / `htop` / `ascii` / `neofetch` / `skills` |
| `--theme` | ❌ (default: `mac`) | `mac` / `windows` / `ubuntu` / `win98` / `winxp` / `editor` |
| `--scheme` | ❌ (default: `dark`) | `dark` / `light` (`editor` theme only) |
| `--ide` | ❌ (default: `vscode`) | `vscode` / `intellij` (`editor` theme only) |
| `--output` | ❌ | Output file (default: `{theme}_style.svg` for `graph`, `{type}_{theme}.svg` for other types) |

Card options use the same names and ranges as the [query parameters](#embedding-in-github-profile--readme): `--repo`, `--top`, `--exclude`, `--lines`, `--state`, `--years`, `--icons` (alias `-i`), `--perline`, `--labels`, `--color`, `--cols`, `--scale`, `--animate`. `--color` on its own turns colour on.

```bash
npm run cli -- --user seuthootdev --theme mac
npm run cli -- --user torvalds --theme ubuntu --output ubuntu_style.svg
npm run cli -- --user torvalds --type stats
npm run cli -- --type skills -i js,ts,react --output skills.svg
npm run cli -- --type repo --repo OWNER/REPO --theme win98
```

### API

```bash
npm install
npm run serve
```

| Type | URL |
|------|-----|
| graph | `http://127.0.0.1:8000/svg?user=YOUR_GITHUB_ID&theme=mac` |
| graph | `http://127.0.0.1:8000/svg/graph?user=YOUR_GITHUB_ID&theme=mac` |
| stats | `http://127.0.0.1:8000/svg/stats?user=YOUR_GITHUB_ID&theme=mac` |
| top-lang | `http://127.0.0.1:8000/svg/top-lang?user=YOUR_GITHUB_ID&theme=mac&top=8` |
| streak | `http://127.0.0.1:8000/svg/streak?user=YOUR_GITHUB_ID&theme=mac` |
| git-log | `http://127.0.0.1:8000/svg/git-log?user=YOUR_GITHUB_ID&theme=mac&lines=8` |
| pr-issue | `http://127.0.0.1:8000/svg/pr-issue?user=YOUR_GITHUB_ID&theme=mac&lines=8` |
| dashboard | `http://127.0.0.1:8000/svg/dashboard?user=YOUR_GITHUB_ID&theme=mac` |
| repo | `http://127.0.0.1:8000/svg/repo?repo=OWNER/REPO&theme=mac` |
| lang-history | `http://127.0.0.1:8000/svg/lang-history?user=YOUR_GITHUB_ID&theme=mac&years=6` |
| htop | `http://127.0.0.1:8000/svg/htop?user=YOUR_GITHUB_ID&theme=mac&lines=8` |
| ascii | `http://127.0.0.1:8000/svg/ascii?user=YOUR_GITHUB_ID&theme=mac` |
| ascii (color) | `http://127.0.0.1:8000/svg/ascii?user=YOUR_GITHUB_ID&theme=mac&color=1` |
| neofetch | `http://127.0.0.1:8000/svg/neofetch?user=YOUR_GITHUB_ID&theme=mac&color=1` |
| skills | `http://127.0.0.1:8000/svg/skills?i=js,ts,react,docker&theme=mac` |

---

## Embedding in GitHub Profile / README

The easiest way is the [card builder](https://github-readme-insight-terminal-asci.vercel.app/): it fills in the URL for you and copies ready-made Markdown or HTML. The URLs below are what it produces.

```
https://github-readme-insight-terminal-asci.vercel.app/svg?user=GITHUB_USERNAME&theme=THEME
https://github-readme-insight-terminal-asci.vercel.app/svg/graph?user=GITHUB_USERNAME&theme=THEME
https://github-readme-insight-terminal-asci.vercel.app/svg/stats?user=GITHUB_USERNAME&theme=THEME
https://github-readme-insight-terminal-asci.vercel.app/svg/top-lang?user=GITHUB_USERNAME&theme=THEME&top=8
https://github-readme-insight-terminal-asci.vercel.app/svg/top-lang?user=GITHUB_USERNAME&theme=THEME&top=8&exclude=dotfiles,my-blog
https://github-readme-insight-terminal-asci.vercel.app/svg/streak?user=GITHUB_USERNAME&theme=THEME
https://github-readme-insight-terminal-asci.vercel.app/svg/git-log?user=GITHUB_USERNAME&theme=THEME&lines=8
https://github-readme-insight-terminal-asci.vercel.app/svg/pr-issue?user=GITHUB_USERNAME&theme=THEME&lines=8
https://github-readme-insight-terminal-asci.vercel.app/svg/dashboard?user=GITHUB_USERNAME&theme=THEME
https://github-readme-insight-terminal-asci.vercel.app/svg/repo?repo=OWNER/REPO&theme=THEME
https://github-readme-insight-terminal-asci.vercel.app/svg/lang-history?user=GITHUB_USERNAME&theme=THEME&years=6
https://github-readme-insight-terminal-asci.vercel.app/svg/htop?user=GITHUB_USERNAME&theme=THEME&lines=8
https://github-readme-insight-terminal-asci.vercel.app/svg/ascii?user=GITHUB_USERNAME&theme=THEME
https://github-readme-insight-terminal-asci.vercel.app/svg/ascii?user=GITHUB_USERNAME&theme=THEME&color=1
https://github-readme-insight-terminal-asci.vercel.app/svg/neofetch?user=GITHUB_USERNAME&theme=THEME&color=1
https://github-readme-insight-terminal-asci.vercel.app/svg/skills?i=ICON1,ICON2,ICON3&theme=THEME
```

| Query | Required | Description |
|-------|----------|-------------|
| `user` | ✅ (optional for `repo` / `contributors` when `repo=owner/name`; optional for `skills`, only names the prompt) | GitHub username (`@name` or a `github.com/name` profile URL also works) |
| `theme` | ❌ (default: `mac`) | `mac` / `windows` / `ubuntu` / `win98` / `winxp` / `editor` |
| `scheme` | ❌ (`editor` only, default: `dark`) | `dark` / `light`. Other themes ignore it. See [Match the reader's dark/light mode](#match-the-readers-darklight-mode) |
| `ide` | ❌ (`editor` only, default: `vscode`) | `vscode` / `intellij` |
| `top` | ❌ (`top-lang` only, default: `6`) | `6`–`12` |
| `exclude` | ❌ (`top-lang` / `git-log` / `htop` / `neofetch` / `dashboard`) | Comma-separated repo names to leave out of the language mix, commit list or process table; case-insensitive (e.g. `dotfiles,my-blog`) |
| `color` | ❌ (`ascii` / `neofetch`, default: mono) | `1` / `true` / `color` (alias: `mode`) |
| `lines` | ❌ (`git-log` / `pr-issue` / `htop`, default: `8`) | Number of rows `3`–`15` |
| `state` | ❌ (`pr-issue` only, default: all) | `open`, `closed`, or `merged`; unknown values keep all states |
| `repo` | ✅ for `repo` / `contributors` | `owner/name`, or just `name` together with `user=owner` |
| `years` | ❌ (`lang-history` only, default: `6`) | Number of years `3`–`10` |
| `i` | ✅ for `skills` | Comma-separated icon names, up to 60 (alias: `icons`) |
| `perline` | ❌ (`skills` only, default: `6`) | Icons per row `1`–`12` |
| `labels` | ❌ (`skills` only, default: on) | `0` / `false` hides the name under each icon |
| `cols` | ❌ (`ascii` only, default: `50`) | ASCII width `24`–`140` (alias: `size`) |
| `scale` | ❌ (default: `1`, ascii: `0.28`) | Size multiplier `0.05`–`3` |
| `animate` | ❌ (default: on) | `0` / `false` / `off` shows the final frame without animation, e.g. for screenshots or a calmer profile. Readers with "reduce motion" already get it |
| `cache_seconds` | ❌ (default: server `CACHE_TTL_SECONDS`) | Keep a card cached longer, clamped to `CACHE_TTL_SECONDS`–`86400`. Ignored when caching is off |

```markdown
[![GitHub contribution graph](https://github-readme-insight-terminal-asci.vercel.app/svg?user=YOUR_GITHUB_ID&theme=mac)](https://github-readme-insight-terminal-asci.vercel.app/)
[![GitHub stats](https://github-readme-insight-terminal-asci.vercel.app/svg/stats?user=YOUR_GITHUB_ID&theme=mac)](https://github-readme-insight-terminal-asci.vercel.app/)
[![GitHub top languages](https://github-readme-insight-terminal-asci.vercel.app/svg/top-lang?user=YOUR_GITHUB_ID&theme=mac&top=8)](https://github-readme-insight-terminal-asci.vercel.app/)
[![GitHub streak](https://github-readme-insight-terminal-asci.vercel.app/svg/streak?user=YOUR_GITHUB_ID&theme=mac)](https://github-readme-insight-terminal-asci.vercel.app/)
[![GitHub git log](https://github-readme-insight-terminal-asci.vercel.app/svg/git-log?user=YOUR_GITHUB_ID&theme=mac)](https://github-readme-insight-terminal-asci.vercel.app/)
[![GitHub git log excluding selected repositories](https://github-readme-insight-terminal-asci.vercel.app/svg/git-log?user=YOUR_GITHUB_ID&theme=mac&exclude=dotfiles,my-blog)](https://github-readme-insight-terminal-asci.vercel.app/)
[![GitHub PRs and issues](https://github-readme-insight-terminal-asci.vercel.app/svg/pr-issue?user=YOUR_GITHUB_ID&theme=mac)](https://github-readme-insight-terminal-asci.vercel.app/)
[![GitHub dashboard](https://github-readme-insight-terminal-asci.vercel.app/svg/dashboard?user=YOUR_GITHUB_ID&theme=mac&scale=0.7)](https://github-readme-insight-terminal-asci.vercel.app/)
[![GitHub repo](https://github-readme-insight-terminal-asci.vercel.app/svg/repo?repo=YOUR_GITHUB_ID/YOUR_REPO&theme=mac)](https://github-readme-insight-terminal-asci.vercel.app/)
[![GitHub language history](https://github-readme-insight-terminal-asci.vercel.app/svg/lang-history?user=YOUR_GITHUB_ID&theme=mac)](https://github-readme-insight-terminal-asci.vercel.app/)
[![GitHub repositories in htop](https://github-readme-insight-terminal-asci.vercel.app/svg/htop?user=YOUR_GITHUB_ID&theme=mac)](https://github-readme-insight-terminal-asci.vercel.app/)
[![ASCII avatar](https://github-readme-insight-terminal-asci.vercel.app/svg/ascii?user=YOUR_GITHUB_ID&theme=mac&color=1)](https://github-readme-insight-terminal-asci.vercel.app/)
[![GitHub neofetch](https://github-readme-insight-terminal-asci.vercel.app/svg/neofetch?user=YOUR_GITHUB_ID&theme=mac&color=1)](https://github-readme-insight-terminal-asci.vercel.app/)
[![Skills](https://github-readme-insight-terminal-asci.vercel.app/svg/skills?i=js,ts,react,nodejs,docker,postgres&theme=mac)](https://github-readme-insight-terminal-asci.vercel.app/)
```

### htop card

`/svg/htop?user=YOUR_GITHUB_ID` draws your public repositories the way `htop` draws processes. It reads the same data as the other cards (your profile, the repositories you own, and your latest 100 public events), so it needs no extra permissions. The labels are borrowed from htop, but every number comes from GitHub:

| htop | What it shows |
|------|---------------|
| CPU meters | Your language mix: the share of your own (non-fork) repositories whose main language is each of your top 4 languages |
| `Mem` | Disk size of the repositories in the table out of all your own repositories |
| `Swp` | Disk size of your forks out of everything you own |
| `Tasks: N, M thr; K running` | N own repositories, M forks, K repositories pushed in the last 7 days |
| `Load average` | Public events per day over the last 1, 7 and 30 days |
| `Uptime` | Age of your GitHub account |
| `Stars` | Stars across your own repositories |
| `PID` | Creation order: your oldest repository is PID 1 |
| `USER` | Repository owner |
| `PRI` / `NI` | Decoration: always 20 / 0, except archived repositories, which are niced to 19 |
| `VIRT` | Repository size (KiB, `M` / `G` above 99999) |
| `RES` / `SHR` | Stars / forks |
| `S` | `R` pushed in the last 7 days, `S` sleeping, `Z` archived |
| `CPU%` | Share of your latest 100 public events (pushes, PRs, issues, releases…) that happened in this repository. The table is sorted by it, then by last push |
| `MEM%` | Share of your stars |
| `TIME+` | Time since the repository was created (days and hours) |
| `Command` | Repository name and main language |

Forks are left out of the table and counted as threads. GitHub only returns events from the last 90 days and the card reads the latest 100, so CPU% and the load average describe recent activity; a busy account can fill 100 events in a few days. `lines=3`–`15` (default `8`) sets how many repositories are listed, and `exclude=` leaves repositories out of the table and every meter. On `win98` / `winxp` htop runs in an MS-DOS Prompt / Command Prompt window; on `editor` it runs in the IDE's terminal panel.

[![GitHub repositories in htop](https://github-readme-insight-terminal-asci.vercel.app/svg/htop?user=YOUR_GITHUB_ID&theme=mac&lines=8)](https://github-readme-insight-terminal-asci.vercel.app/)

### Match the reader's dark/light mode

GitHub shows a different image to dark-mode and light-mode readers when you wrap the card in `<picture>` with `prefers-color-scheme`:

```html
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://github-readme-insight-terminal-asci.vercel.app/svg/stats?user=YOUR_ID&theme=editor&scheme=dark" />
  <source media="(prefers-color-scheme: light)" srcset="https://github-readme-insight-terminal-asci.vercel.app/svg/stats?user=YOUR_ID&theme=editor&scheme=light" />
  <img alt="GitHub stats" src="https://github-readme-insight-terminal-asci.vercel.app/svg/stats?user=YOUR_ID&theme=editor&scheme=dark" />
</picture>
```

This works with any card type and any pair of themes, e.g. `theme=mac` for dark mode and `theme=win98` for light mode.

---

## Deployment

The public instance runs on **Vercel**. `src/server.js` exports the Express app, which Vercel picks up as a serverless function. Outside Vercel it listens on `PORT`.

To host your own instance:

1. Fork this repository and import it into Vercel (or run `npm run serve` on any Node.js 18+ host).
2. Set the environment variables below. For local runs you can put them in a `.env` file at the repo root, which `src/server.js` loads automatically.

| Variable | Required | Description |
|----------|----------|-------------|
| `GITHUB_TOKEN` (or `GH_TOKEN`) | Recommended | GitHub personal access token used for GitHub API calls (`stats`, `top-lang`, `streak`, `git-log`, `pr-issue`, `repo`, `lang-history`, `htop`, `ascii`, `neofetch`, `dashboard`). It needs no scopes, since only public data is read. Without it, requests share the 60 req/hour unauthenticated rate limit and cards will start failing quickly. `lang-history` uses the GraphQL API and always requires a token. |
| `PORT` | ❌ (default: `8000`) | Port for the local server |
| `CACHE_TTL_SECONDS` | ❌ (default: `21600`) | How long a rendered card is reused, both in memory and by the CDN. `0` disables caching |
| `CACHE_MAX_ENTRIES` | ❌ (default: `500`) | Max number of rendered cards kept in memory per server instance (least recently used are dropped first) |
| `LOG_GITHUB_TOKEN_USAGE` | ❌ | Set to `1` to log whether a token was used for each `stats` API call |

The `graph` card reads the public contribution calendar and does not need a token.

### Caching

Cards are cached in two layers so popular cards don't burn through the GitHub API rate limit:

- **In memory**: each server instance keeps rendered cards for `CACHE_TTL_SECONDS` (default 6 hours), and identical requests that arrive while a card is rendering share the same result. The `X-Cache: HIT | MISS` response header shows which one you got.
- **CDN / browser**: successful responses are sent with `Cache-Control: public, max-age=21600, s-maxage=21600, stale-while-revalidate=86400`, so Vercel's CDN can answer repeat requests without running the function at all.

Add `cache_seconds=N` to a card URL to keep it cached longer (up to 86400 seconds). It can only extend the server default, never shorten it, and applies to both the in-memory entry and `Cache-Control`. It is ignored when `CACHE_TTL_SECONDS=0`.

As a result cards may take up to **6 hours** to reflect new activity by default, and GitHub's image proxy (camo) can cache them for a while on top of that. Error cards are cached for 5 minutes (`public, max-age=300, s-maxage=300`), so a rate-limited card is not re-rendered on every view but recovers soon after.

---

## Theme comparison

Every card in each look. `windows` and `ubuntu` draw the same terminal as `mac` with their own colors, so only `mac` is shown here (see the examples at the top for the other two). `VS Code` and `IntelliJ` are the `editor` theme, the second with `ide=intellij`. Click a thumbnail to open it full size.

<table>
<tr><th></th><th><code>mac</code></th><th><code>win98</code></th><th><code>winxp</code></th><th><code>VS Code</code></th><th><code>IntelliJ</code></th></tr>
<tr><td><b>Contribution graph</b></td><td align="center"><a href="https://github-readme-insight-terminal-asci.vercel.app/svg?user=torvalds&theme=mac"><img src="https://github-readme-insight-terminal-asci.vercel.app/svg?user=torvalds&theme=mac" width="150" alt="mac Contribution graph"></a></td><td align="center"><a href="https://github-readme-insight-terminal-asci.vercel.app/svg?user=torvalds&theme=win98"><img src="https://github-readme-insight-terminal-asci.vercel.app/svg?user=torvalds&theme=win98" width="150" alt="win98 Contribution graph"></a></td><td align="center"><a href="https://github-readme-insight-terminal-asci.vercel.app/svg?user=torvalds&theme=winxp"><img src="https://github-readme-insight-terminal-asci.vercel.app/svg?user=torvalds&theme=winxp" width="150" alt="winxp Contribution graph"></a></td><td align="center"><a href="https://github-readme-insight-terminal-asci.vercel.app/svg?user=torvalds&theme=editor"><img src="https://github-readme-insight-terminal-asci.vercel.app/svg?user=torvalds&theme=editor" width="150" alt="VS Code Contribution graph"></a></td><td align="center"><a href="https://github-readme-insight-terminal-asci.vercel.app/svg?user=torvalds&theme=editor&ide=intellij"><img src="https://github-readme-insight-terminal-asci.vercel.app/svg?user=torvalds&theme=editor&ide=intellij" width="150" alt="IntelliJ Contribution graph"></a></td></tr>
<tr><td><b>Stats</b></td><td align="center"><a href="https://github-readme-insight-terminal-asci.vercel.app/svg/stats?user=torvalds&theme=mac"><img src="https://github-readme-insight-terminal-asci.vercel.app/svg/stats?user=torvalds&theme=mac" width="150" alt="mac Stats"></a></td><td align="center"><a href="https://github-readme-insight-terminal-asci.vercel.app/svg/stats?user=torvalds&theme=win98"><img src="https://github-readme-insight-terminal-asci.vercel.app/svg/stats?user=torvalds&theme=win98" width="150" alt="win98 Stats"></a></td><td align="center"><a href="https://github-readme-insight-terminal-asci.vercel.app/svg/stats?user=torvalds&theme=winxp"><img src="https://github-readme-insight-terminal-asci.vercel.app/svg/stats?user=torvalds&theme=winxp" width="150" alt="winxp Stats"></a></td><td align="center"><a href="https://github-readme-insight-terminal-asci.vercel.app/svg/stats?user=torvalds&theme=editor"><img src="https://github-readme-insight-terminal-asci.vercel.app/svg/stats?user=torvalds&theme=editor" width="150" alt="VS Code Stats"></a></td><td align="center"><a href="https://github-readme-insight-terminal-asci.vercel.app/svg/stats?user=torvalds&theme=editor&ide=intellij"><img src="https://github-readme-insight-terminal-asci.vercel.app/svg/stats?user=torvalds&theme=editor&ide=intellij" width="150" alt="IntelliJ Stats"></a></td></tr>
<tr><td><b>Top languages</b></td><td align="center"><a href="https://github-readme-insight-terminal-asci.vercel.app/svg/top-lang?user=torvalds&theme=mac&top=8"><img src="https://github-readme-insight-terminal-asci.vercel.app/svg/top-lang?user=torvalds&theme=mac&top=8" width="150" alt="mac Top languages"></a></td><td align="center"><a href="https://github-readme-insight-terminal-asci.vercel.app/svg/top-lang?user=torvalds&theme=win98&top=8"><img src="https://github-readme-insight-terminal-asci.vercel.app/svg/top-lang?user=torvalds&theme=win98&top=8" width="150" alt="win98 Top languages"></a></td><td align="center"><a href="https://github-readme-insight-terminal-asci.vercel.app/svg/top-lang?user=torvalds&theme=winxp&top=8"><img src="https://github-readme-insight-terminal-asci.vercel.app/svg/top-lang?user=torvalds&theme=winxp&top=8" width="150" alt="winxp Top languages"></a></td><td align="center"><a href="https://github-readme-insight-terminal-asci.vercel.app/svg/top-lang?user=torvalds&theme=editor&top=8"><img src="https://github-readme-insight-terminal-asci.vercel.app/svg/top-lang?user=torvalds&theme=editor&top=8" width="150" alt="VS Code Top languages"></a></td><td align="center"><a href="https://github-readme-insight-terminal-asci.vercel.app/svg/top-lang?user=torvalds&theme=editor&top=8&ide=intellij"><img src="https://github-readme-insight-terminal-asci.vercel.app/svg/top-lang?user=torvalds&theme=editor&top=8&ide=intellij" width="150" alt="IntelliJ Top languages"></a></td></tr>
<tr><td><b>Streak</b></td><td align="center"><a href="https://github-readme-insight-terminal-asci.vercel.app/svg/streak?user=torvalds&theme=mac"><img src="https://github-readme-insight-terminal-asci.vercel.app/svg/streak?user=torvalds&theme=mac" width="150" alt="mac Streak"></a></td><td align="center"><a href="https://github-readme-insight-terminal-asci.vercel.app/svg/streak?user=torvalds&theme=win98"><img src="https://github-readme-insight-terminal-asci.vercel.app/svg/streak?user=torvalds&theme=win98" width="150" alt="win98 Streak"></a></td><td align="center"><a href="https://github-readme-insight-terminal-asci.vercel.app/svg/streak?user=torvalds&theme=winxp"><img src="https://github-readme-insight-terminal-asci.vercel.app/svg/streak?user=torvalds&theme=winxp" width="150" alt="winxp Streak"></a></td><td align="center"><a href="https://github-readme-insight-terminal-asci.vercel.app/svg/streak?user=torvalds&theme=editor"><img src="https://github-readme-insight-terminal-asci.vercel.app/svg/streak?user=torvalds&theme=editor" width="150" alt="VS Code Streak"></a></td><td align="center"><a href="https://github-readme-insight-terminal-asci.vercel.app/svg/streak?user=torvalds&theme=editor&ide=intellij"><img src="https://github-readme-insight-terminal-asci.vercel.app/svg/streak?user=torvalds&theme=editor&ide=intellij" width="150" alt="IntelliJ Streak"></a></td></tr>
<tr><td><b>Git log</b></td><td align="center"><a href="https://github-readme-insight-terminal-asci.vercel.app/svg/git-log?user=sindresorhus&theme=mac"><img src="https://github-readme-insight-terminal-asci.vercel.app/svg/git-log?user=sindresorhus&theme=mac" width="150" alt="mac Git log"></a></td><td align="center"><a href="https://github-readme-insight-terminal-asci.vercel.app/svg/git-log?user=sindresorhus&theme=win98"><img src="https://github-readme-insight-terminal-asci.vercel.app/svg/git-log?user=sindresorhus&theme=win98" width="150" alt="win98 Git log"></a></td><td align="center"><a href="https://github-readme-insight-terminal-asci.vercel.app/svg/git-log?user=sindresorhus&theme=winxp"><img src="https://github-readme-insight-terminal-asci.vercel.app/svg/git-log?user=sindresorhus&theme=winxp" width="150" alt="winxp Git log"></a></td><td align="center"><a href="https://github-readme-insight-terminal-asci.vercel.app/svg/git-log?user=sindresorhus&theme=editor"><img src="https://github-readme-insight-terminal-asci.vercel.app/svg/git-log?user=sindresorhus&theme=editor" width="150" alt="VS Code Git log"></a></td><td align="center"><a href="https://github-readme-insight-terminal-asci.vercel.app/svg/git-log?user=sindresorhus&theme=editor&ide=intellij"><img src="https://github-readme-insight-terminal-asci.vercel.app/svg/git-log?user=sindresorhus&theme=editor&ide=intellij" width="150" alt="IntelliJ Git log"></a></td></tr>
<tr><td><b>PRs & issues</b></td><td align="center"><a href="https://github-readme-insight-terminal-asci.vercel.app/svg/pr-issue?user=sindresorhus&theme=mac"><img src="https://github-readme-insight-terminal-asci.vercel.app/svg/pr-issue?user=sindresorhus&theme=mac" width="150" alt="mac PRs & issues"></a></td><td align="center"><a href="https://github-readme-insight-terminal-asci.vercel.app/svg/pr-issue?user=sindresorhus&theme=win98"><img src="https://github-readme-insight-terminal-asci.vercel.app/svg/pr-issue?user=sindresorhus&theme=win98" width="150" alt="win98 PRs & issues"></a></td><td align="center"><a href="https://github-readme-insight-terminal-asci.vercel.app/svg/pr-issue?user=sindresorhus&theme=winxp"><img src="https://github-readme-insight-terminal-asci.vercel.app/svg/pr-issue?user=sindresorhus&theme=winxp" width="150" alt="winxp PRs & issues"></a></td><td align="center"><a href="https://github-readme-insight-terminal-asci.vercel.app/svg/pr-issue?user=sindresorhus&theme=editor"><img src="https://github-readme-insight-terminal-asci.vercel.app/svg/pr-issue?user=sindresorhus&theme=editor" width="150" alt="VS Code PRs & issues"></a></td><td align="center"><a href="https://github-readme-insight-terminal-asci.vercel.app/svg/pr-issue?user=sindresorhus&theme=editor&ide=intellij"><img src="https://github-readme-insight-terminal-asci.vercel.app/svg/pr-issue?user=sindresorhus&theme=editor&ide=intellij" width="150" alt="IntelliJ PRs & issues"></a></td></tr>
<tr><td><b>Repo</b></td><td align="center"><a href="https://github-readme-insight-terminal-asci.vercel.app/svg/repo?repo=sindresorhus/got&theme=mac"><img src="https://github-readme-insight-terminal-asci.vercel.app/svg/repo?repo=sindresorhus/got&theme=mac" width="150" alt="mac Repo"></a></td><td align="center"><a href="https://github-readme-insight-terminal-asci.vercel.app/svg/repo?repo=sindresorhus/got&theme=win98"><img src="https://github-readme-insight-terminal-asci.vercel.app/svg/repo?repo=sindresorhus/got&theme=win98" width="150" alt="win98 Repo"></a></td><td align="center"><a href="https://github-readme-insight-terminal-asci.vercel.app/svg/repo?repo=sindresorhus/got&theme=winxp"><img src="https://github-readme-insight-terminal-asci.vercel.app/svg/repo?repo=sindresorhus/got&theme=winxp" width="150" alt="winxp Repo"></a></td><td align="center"><a href="https://github-readme-insight-terminal-asci.vercel.app/svg/repo?repo=sindresorhus/got&theme=editor"><img src="https://github-readme-insight-terminal-asci.vercel.app/svg/repo?repo=sindresorhus/got&theme=editor" width="150" alt="VS Code Repo"></a></td><td align="center"><a href="https://github-readme-insight-terminal-asci.vercel.app/svg/repo?repo=sindresorhus/got&theme=editor&ide=intellij"><img src="https://github-readme-insight-terminal-asci.vercel.app/svg/repo?repo=sindresorhus/got&theme=editor&ide=intellij" width="150" alt="IntelliJ Repo"></a></td></tr>
<tr><td><b>Language history</b></td><td align="center"><a href="https://github-readme-insight-terminal-asci.vercel.app/svg/lang-history?user=mitchellh&theme=mac"><img src="https://github-readme-insight-terminal-asci.vercel.app/svg/lang-history?user=mitchellh&theme=mac" width="150" alt="mac Language history"></a></td><td align="center"><a href="https://github-readme-insight-terminal-asci.vercel.app/svg/lang-history?user=mitchellh&theme=win98"><img src="https://github-readme-insight-terminal-asci.vercel.app/svg/lang-history?user=mitchellh&theme=win98" width="150" alt="win98 Language history"></a></td><td align="center"><a href="https://github-readme-insight-terminal-asci.vercel.app/svg/lang-history?user=mitchellh&theme=winxp"><img src="https://github-readme-insight-terminal-asci.vercel.app/svg/lang-history?user=mitchellh&theme=winxp" width="150" alt="winxp Language history"></a></td><td align="center"><a href="https://github-readme-insight-terminal-asci.vercel.app/svg/lang-history?user=mitchellh&theme=editor"><img src="https://github-readme-insight-terminal-asci.vercel.app/svg/lang-history?user=mitchellh&theme=editor" width="150" alt="VS Code Language history"></a></td><td align="center"><a href="https://github-readme-insight-terminal-asci.vercel.app/svg/lang-history?user=mitchellh&theme=editor&ide=intellij"><img src="https://github-readme-insight-terminal-asci.vercel.app/svg/lang-history?user=mitchellh&theme=editor&ide=intellij" width="150" alt="IntelliJ Language history"></a></td></tr>
<tr><td><b>htop</b></td><td align="center"><a href="https://github-readme-insight-terminal-asci.vercel.app/svg/htop?user=torvalds&theme=mac"><img src="https://github-readme-insight-terminal-asci.vercel.app/svg/htop?user=torvalds&theme=mac" width="150" alt="mac htop"></a></td><td align="center"><a href="https://github-readme-insight-terminal-asci.vercel.app/svg/htop?user=torvalds&theme=win98"><img src="https://github-readme-insight-terminal-asci.vercel.app/svg/htop?user=torvalds&theme=win98" width="150" alt="win98 htop"></a></td><td align="center"><a href="https://github-readme-insight-terminal-asci.vercel.app/svg/htop?user=torvalds&theme=winxp"><img src="https://github-readme-insight-terminal-asci.vercel.app/svg/htop?user=torvalds&theme=winxp" width="150" alt="winxp htop"></a></td><td align="center"><a href="https://github-readme-insight-terminal-asci.vercel.app/svg/htop?user=torvalds&theme=editor"><img src="https://github-readme-insight-terminal-asci.vercel.app/svg/htop?user=torvalds&theme=editor" width="150" alt="VS Code htop"></a></td><td align="center"><a href="https://github-readme-insight-terminal-asci.vercel.app/svg/htop?user=torvalds&theme=editor&ide=intellij"><img src="https://github-readme-insight-terminal-asci.vercel.app/svg/htop?user=torvalds&theme=editor&ide=intellij" width="150" alt="IntelliJ htop"></a></td></tr>
<tr><td><b>Dashboard</b></td><td align="center"><a href="https://github-readme-insight-terminal-asci.vercel.app/svg/dashboard?user=torvalds&theme=mac"><img src="https://github-readme-insight-terminal-asci.vercel.app/svg/dashboard?user=torvalds&theme=mac" width="150" alt="mac Dashboard"></a></td><td align="center"><a href="https://github-readme-insight-terminal-asci.vercel.app/svg/dashboard?user=torvalds&theme=win98"><img src="https://github-readme-insight-terminal-asci.vercel.app/svg/dashboard?user=torvalds&theme=win98" width="150" alt="win98 Dashboard"></a></td><td align="center"><a href="https://github-readme-insight-terminal-asci.vercel.app/svg/dashboard?user=torvalds&theme=winxp"><img src="https://github-readme-insight-terminal-asci.vercel.app/svg/dashboard?user=torvalds&theme=winxp" width="150" alt="winxp Dashboard"></a></td><td align="center"><a href="https://github-readme-insight-terminal-asci.vercel.app/svg/dashboard?user=torvalds&theme=editor"><img src="https://github-readme-insight-terminal-asci.vercel.app/svg/dashboard?user=torvalds&theme=editor" width="150" alt="VS Code Dashboard"></a></td><td align="center"><a href="https://github-readme-insight-terminal-asci.vercel.app/svg/dashboard?user=torvalds&theme=editor&ide=intellij"><img src="https://github-readme-insight-terminal-asci.vercel.app/svg/dashboard?user=torvalds&theme=editor&ide=intellij" width="150" alt="IntelliJ Dashboard"></a></td></tr>
<tr><td><b>GitHub neofetch</b></td><td align="center"><a href="https://github-readme-insight-terminal-asci.vercel.app/svg/neofetch?user=torvalds&theme=mac&color=1"><img src="https://github-readme-insight-terminal-asci.vercel.app/svg/neofetch?user=torvalds&theme=mac&color=1" width="150" alt="mac GitHub neofetch"></a></td><td align="center"><a href="https://github-readme-insight-terminal-asci.vercel.app/svg/neofetch?user=torvalds&theme=win98&color=1"><img src="https://github-readme-insight-terminal-asci.vercel.app/svg/neofetch?user=torvalds&theme=win98&color=1" width="150" alt="win98 GitHub neofetch"></a></td><td align="center"><a href="https://github-readme-insight-terminal-asci.vercel.app/svg/neofetch?user=torvalds&theme=winxp&color=1"><img src="https://github-readme-insight-terminal-asci.vercel.app/svg/neofetch?user=torvalds&theme=winxp&color=1" width="150" alt="winxp GitHub neofetch"></a></td><td align="center"><a href="https://github-readme-insight-terminal-asci.vercel.app/svg/neofetch?user=torvalds&theme=editor&color=1"><img src="https://github-readme-insight-terminal-asci.vercel.app/svg/neofetch?user=torvalds&theme=editor&color=1" width="150" alt="VS Code GitHub neofetch"></a></td><td align="center"><a href="https://github-readme-insight-terminal-asci.vercel.app/svg/neofetch?user=torvalds&theme=editor&color=1&ide=intellij"><img src="https://github-readme-insight-terminal-asci.vercel.app/svg/neofetch?user=torvalds&theme=editor&color=1&ide=intellij" width="150" alt="IntelliJ GitHub neofetch"></a></td></tr>
<tr><td><b>ASCII avatar</b></td><td align="center"><a href="https://github-readme-insight-terminal-asci.vercel.app/svg/ascii?user=torvalds&theme=mac"><img src="https://github-readme-insight-terminal-asci.vercel.app/svg/ascii?user=torvalds&theme=mac" width="150" alt="mac ASCII avatar"></a></td><td align="center"><a href="https://github-readme-insight-terminal-asci.vercel.app/svg/ascii?user=torvalds&theme=win98"><img src="https://github-readme-insight-terminal-asci.vercel.app/svg/ascii?user=torvalds&theme=win98" width="150" alt="win98 ASCII avatar"></a></td><td align="center"><a href="https://github-readme-insight-terminal-asci.vercel.app/svg/ascii?user=torvalds&theme=winxp"><img src="https://github-readme-insight-terminal-asci.vercel.app/svg/ascii?user=torvalds&theme=winxp" width="150" alt="winxp ASCII avatar"></a></td><td align="center"><a href="https://github-readme-insight-terminal-asci.vercel.app/svg/ascii?user=torvalds&theme=editor"><img src="https://github-readme-insight-terminal-asci.vercel.app/svg/ascii?user=torvalds&theme=editor" width="150" alt="VS Code ASCII avatar"></a></td><td align="center"><a href="https://github-readme-insight-terminal-asci.vercel.app/svg/ascii?user=torvalds&theme=editor&ide=intellij"><img src="https://github-readme-insight-terminal-asci.vercel.app/svg/ascii?user=torvalds&theme=editor&ide=intellij" width="150" alt="IntelliJ ASCII avatar"></a></td></tr>
<tr><td><b>Skills</b></td><td align="center"><a href="https://github-readme-insight-terminal-asci.vercel.app/svg/skills?i=js,ts,react,nodejs,docker,postgres&theme=mac"><img src="https://github-readme-insight-terminal-asci.vercel.app/svg/skills?i=js,ts,react,nodejs,docker,postgres&theme=mac" width="150" alt="mac Skills"></a></td><td align="center"><a href="https://github-readme-insight-terminal-asci.vercel.app/svg/skills?i=js,ts,react,nodejs,docker,postgres&theme=win98"><img src="https://github-readme-insight-terminal-asci.vercel.app/svg/skills?i=js,ts,react,nodejs,docker,postgres&theme=win98" width="150" alt="win98 Skills"></a></td><td align="center"><a href="https://github-readme-insight-terminal-asci.vercel.app/svg/skills?i=js,ts,react,nodejs,docker,postgres&theme=winxp"><img src="https://github-readme-insight-terminal-asci.vercel.app/svg/skills?i=js,ts,react,nodejs,docker,postgres&theme=winxp" width="150" alt="winxp Skills"></a></td><td align="center"><a href="https://github-readme-insight-terminal-asci.vercel.app/svg/skills?i=js,ts,react,nodejs,docker,postgres&theme=editor"><img src="https://github-readme-insight-terminal-asci.vercel.app/svg/skills?i=js,ts,react,nodejs,docker,postgres&theme=editor" width="150" alt="VS Code Skills"></a></td><td align="center"><a href="https://github-readme-insight-terminal-asci.vercel.app/svg/skills?i=js,ts,react,nodejs,docker,postgres&theme=editor&ide=intellij"><img src="https://github-readme-insight-terminal-asci.vercel.app/svg/skills?i=js,ts,react,nodejs,docker,postgres&theme=editor&ide=intellij" width="150" alt="IntelliJ Skills"></a></td></tr>
</table>

---

## Contributing

Bug reports, new themes, and docs/code improvements are welcome.

1. Fork this repository.
2. Create a branch (`git checkout -b feature/your-feature`).
3. Commit and push your changes.
4. Open a Pull Request.

### Tests

```bash
npm test
```

Every card type has an SVG snapshot in `test/__snapshots__/`, rendered offline from GitHub responses recorded in `test/fixtures/github.json` at a frozen date, so tests don't need a token or network access. CI runs them on Node 20, 22 and 24 for every push and pull request.

- Changed how a card looks on purpose? Run `UPDATE_SNAPSHOTS=1 npm test` and check the SVG diff before committing.
- Changed which GitHub endpoints a card calls? Re-record with `RECORD_FIXTURES=1 npm test` (needs `GITHUB_TOKEN` in `.env`).

The `skills` icons are precomputed into `src/skillIconsData.js`. After bumping the `simple-icons` devDependency, regenerate it with `npm run build:icons` (takes a couple of minutes).

### Not ready to code?

That is fine too. Starring the repo or sharing a card you made also helps other people find the project.

### Contributors

Thanks to everyone who has sent a fix or a feature:

<a href="https://github.com/seuthootDev/github-readme-insight-terminal-ascii/graphs/contributors"><img src="https://github-readme-insight-terminal-asci.vercel.app/svg/contributors?repo=seuthootDev/github-readme-insight-terminal-ascii" alt="Contributors" /></a>

This is the `contributors` card; use it for your own repo with `https://github-readme-insight-terminal-asci.vercel.app/svg/contributors?repo=OWNER/REPO`.

---

## More from the same author

Like terminal ASCII cards? These sister projects turn GitHub activity into **zodiac profile cards** — embed as SVG in your README, or pin a Gist (productive-box style).

### [github-readme-zodiac](https://github.com/seuthootDev/github-readme-zodiac)

Western zodiac cards from your GitHub stats — constellation art, traits like Consistency / Builder, SVG or pinned Gist.

![Developer Zodiac](https://github-readme-zodiac.vercel.app/api/card?username=torvalds)

```md
![Developer Zodiac](https://github-readme-zodiac.vercel.app/api/card?username=YOUR_USERNAME)
```

### [github-readme-chinese-zodiac](https://github.com/seuthootDev/github-readme-chinese-zodiac)

Asian zodiac (生肖) cards — the 12 animals, SVG or pinned Gist, same GitHub signals with Asian-flavored trait names.

![Asian Zodiac](https://github-readme-chinese-zodiac.vercel.app/api/card?username=torvalds&glow=1)

```md
![Asian Zodiac](https://github-readme-chinese-zodiac.vercel.app/api/card?username=YOUR_USERNAME&glow=1)
```

### [claude-gh-guard](https://github.com/seuthootDev/claude-gh-guard)

Not a card, but a tool for anyone juggling personal and work GitHub accounts in [Claude Code](https://claude.com/claude-code). It shows the GitHub and Claude account in use on the status line, and blocks `git commit`, `git push` and `gh pr create` when the account is definitely the wrong one for the repo.

![Matching account](https://raw.githubusercontent.com/seuthootDev/claude-gh-guard/main/assets/match.png)

![Wrong account, gh pr create blocked](https://raw.githubusercontent.com/seuthootDev/claude-gh-guard/main/assets/mismatch.png)

![No remote, nothing to check](https://raw.githubusercontent.com/seuthootDev/claude-gh-guard/main/assets/no-remote.png)

```sh
npx claude-gh-guard init
```

---

## Star History

<a href="https://star-history.com/#seuthootDev/github-readme-insight-terminal-ascii&Date">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/svg?repos=seuthootDev/github-readme-insight-terminal-ascii&type=Date&theme=dark" />
    <source media="(prefers-color-scheme: light)" srcset="https://api.star-history.com/svg?repos=seuthootDev/github-readme-insight-terminal-ascii&type=Date" />
    <img alt="Star History Chart" src="https://api.star-history.com/svg?repos=seuthootDev/github-readme-insight-terminal-ascii&type=Date" />
  </picture>
</a>
