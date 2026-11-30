# Issue backlog

Drafted issues waiting to be opened. Every day at 13:00 KST the
[`Release a backlog issue`](../workflows/release-backlog-issue.yml) workflow opens the
first draft (sorted by file name) whose title doesn't exist as an issue yet.

To add one, create `NN-short-name.md`:

```markdown
---
title: "Short, specific issue title"
labels: enhancement, good first issue
---
Issue body in Markdown.
```

A draft counts as published once an issue with the same title exists, so don't
rename an issue before its draft is removed. Published drafts can be deleted any time.
Run the workflow by hand (with "dry run") to see what would be opened next.
