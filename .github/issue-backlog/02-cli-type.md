---
title: "CLI: add --type to write any card, not just the graph"
labels: enhancement, good first issue
---
Part of #3. The CLI (`src/cli.js`) always writes the contribution graph, but `generateSvg()` in `src/renderer.js` already renders every card type. This issue adds just the `--type` switch; card-specific options come in a follow-up.

**What to do**
- Parse `--type <name>` in `parseArgs()` (default `graph`) and pass it to `generateSvg()`.
- Reject unknown types with the list from `getAvailableRenderTypes()`, the same way unknown themes are rejected.
- Only print the coloured terminal grid (`printGrid`) for `graph`; other types just write the SVG.
- Default output file: `{type}_{theme}.svg` for other types. Keep `{theme}_style.svg` for `graph` so nothing changes for existing users.
- Update `printHelp()` and the CLI table in the README.

**Done when**
- `node src/cli.js --user torvalds --type stats` writes a stats SVG.
- `--type nope` prints an error and exits with code 1.
- In the PR description, a screenshot of a card the CLI wrote for **your own GitHub username** (any type other than `graph`).
- `npm test` passes.
