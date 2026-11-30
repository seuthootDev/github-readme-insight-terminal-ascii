---
title: "Apply exclude= to the languages on the neofetch and dashboard cards"
labels: enhancement, good first issue
---
`exclude=repo1,repo2` removes repos from the `top-lang` card (and from `git-log`, see #24), but the `neofetch` and `dashboard` cards still count those repos in their language lists, so one user's cards can disagree.

**What to do**
- `server.js` and `renderer.js` already pass `excludeRepos` to every renderer; nothing changes there.
- `src/neofetch.js`: drop excluded repos before `topLanguages(repos, 3)`.
- `src/dashboard.js`: drop excluded repos before `aggregateLanguages(repos)`.
- Reuse `normalizeExcludedRepos()` (in `src/topLanguage.js`, or in `src/constants.js` if #24 has moved it there) so matching stays case-insensitive and accepts `owner/name`.
- Show the "Exclude repos" field for `neofetch` and `dashboard` in the builder (`src/builder.html`, `FIELDS`) and update the `exclude` row in the README query table.

**Done when**
- New snapshot cases in `test/cards.test.js` (e.g. `neofetch-mac-exclude`, `dashboard-mac-exclude`) show a language disappearing. Pick a repo from `test/fixtures/github.json` that contributes a language; excluding only removes data, so no new fixtures are needed.
- Existing snapshots are unchanged.
- In the PR description, a before/after screenshot of the `neofetch` card for **your own GitHub username** with one of your repos excluded.
- `npm test` passes.
