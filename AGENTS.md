## Reference project

`web/` is the upstream (in a real project, a git submodule pinned to the version we port from).
`mobile/src/shared` here maps to `web/src/shared` there (`scripts/ref-diff.config.js`).

- One file: `bun run ref:diff <path>` opens it next to its upstream version.
- Everything: `bun run ref:dump` writes one Markdown diff per changed file to `ref-diff/`.
  If a ported file differs from the reference by more than formatting, that difference is the gap.
