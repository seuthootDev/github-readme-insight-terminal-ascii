---
title: "Builder: add a dark/light <picture> snippet for the editor theme"
labels: enhancement, good first issue
---
The `editor` theme has `scheme=dark` and `scheme=light`, and GitHub can serve a different image per reader with `<picture>` and `prefers-color-scheme`. The builder (`src/builder.html`) only offers Markdown, HTML and URL snippets, so people have to write the `<picture>` block by hand.

**What to do**
- Add a fourth snippet, "HTML (follows dark/light mode)", with a Copy button like the others (see the `data-copy` buttons and the `out` object).
- Show it only when the theme is `editor`, built from the current URL with `scheme=dark` and `scheme=light`:

```html
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="…&theme=editor&scheme=dark" />
  <source media="(prefers-color-scheme: light)" srcset="…&theme=editor&scheme=light" />
  <img alt="…" src="…&theme=editor&scheme=dark" />
</picture>
```

- Keep the link back to the builder that the other snippets add.

**Done when**
- Picking the editor theme shows the snippet, and the copied text is valid HTML. Other themes hide it.
- In the PR description, a screenshot of the builder showing the new snippet for **your own GitHub username**.
- `npm test` passes (the builder test in `test/server.test.js` checks the page).
