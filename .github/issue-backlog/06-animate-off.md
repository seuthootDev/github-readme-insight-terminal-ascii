---
title: "Add animate=0 to show a card's final frame without animation"
labels: enhancement, good first issue
---
Every card types itself out with CSS animations. People who turn on "reduce motion" already get the final frame (`REDUCED_MOTION_CSS` in `src/constants.js`), but some people want a static card for every reader, e.g. for screenshots, slides or a calmer profile.

**What to do**
- Add an `animate` query parameter: `0` / `false` / `off` turns animation off. Anything else, or no value, keeps today's behaviour.
- In `src/constants.js`, export the same rules as `REDUCED_MOTION_CSS` without the `@media` wrapper (e.g. `STATIC_CSS`), built from one shared string so the two can't drift apart.
- Parse it in `handleSvgRequest()` (`src/server.js`) and pass it through `src/renderer.js`. When it is off, insert `STATIC_CSS` before the first `</style>` of the generated SVG. Doing this once in the renderer means no card file has to change.
- Add an "Animation" checkbox to the builder (`src/builder.html`) and a row to the README query table.

**Done when**
- A snapshot case such as `stats-mac-static` contains the static rules, and the normal `stats-mac` snapshot is unchanged.
- In the PR description, a screenshot of a card rendered with `animate=0` for **your own GitHub username**.
- `npm test` passes.
