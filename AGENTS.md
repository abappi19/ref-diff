## Reference project

`references/upstream/` is a git submodule pinned to the upstream version we port from.
`src/shared` here maps to `src/shared` there (`ref-diff.config.js`).

- One file: `npx ref-diff diff <path>` opens it next to its upstream version (add `--print` to get the diff as text).
- Everything: `npx ref-diff dump --clean` writes one Markdown diff per changed file to `ref-diff/`.
  If a ported file differs from the reference by more than formatting, that difference is the gap.
