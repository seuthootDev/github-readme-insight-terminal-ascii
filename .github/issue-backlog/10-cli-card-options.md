---
title: "CLI: add the card options (--top, --lines, --repo, --icons, …)"
labels: enhancement, good first issue
---
Part of #3, building on the CLI `--type` option. Once the CLI can write any card, it needs the options those cards take.

**What to do**
- In `parseArgs()` (`src/cli.js`), add options named like the URL parameters: `--repo`, `--top`, `--lines`, `--years`, `--icons` (alias `-i`), `--perline`, `--labels`, `--color`, `--cols`, `--scale`, `--exclude` and `--state`.
- Parse and clamp them the way `handleSvgRequest()` in `src/server.js` does. Moving that parsing into a small helper both files share is welcome but not required.
- `--user` becomes optional for `--type skills`, and for `--type repo` with `--repo owner/name`, as in the API.
- Update `printHelp()` and the CLI table in the README.

**Done when**
- `node src/cli.js --type skills --icons js,ts,react` and `node src/cli.js --type repo --repo expressjs/express` write SVGs.
- A unit test covers the argument parsing (export `parseArgs` or the helper).
- In the PR description, a screenshot of a card written with a few of the new options for **your own GitHub username**.
- `npm test` passes.
