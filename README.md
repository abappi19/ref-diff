# ref-diff example

A small web app and a mobile app whose shared code started as a copy of the web code, plus the scripts that diff the copy against its upstream. It is the example for the blog post [Porting a Live Web App to Mobile While It Kept Changing](https://abappi19.axonpack.dev/blogs/porting-a-live-web-app-to-mobile-while-it-kept-changing), and it uses the same function names as the post.

- `web/` is the upstream: a Vite, React and TypeScript app with its shared code in `web/src/shared/`.
- `mobile/` is an Expo app. `mobile/src/shared/` is a copy of the web code that has drifted on purpose.
- `scripts/` has the config (`ref-diff.config.js`), the bulk dump (`generate-ref-diff.js`), the single-file diff (`diff-with-reference.js`) and the copy-back (`copy-reference-to-current.js`). It is plain Node with no dependencies, except that it calls `oxfmt` to format a temporary copy of the reference.

## Quick start

```bash
bun install
bun run ref-diff
```

Expected output:

```
differ    mobile/src/shared/schema.ts
missing   mobile/src/shared/store.ts
1 differ, 2 identical, 1 missing, 0 unmatched
```

| File | What happened |
| --- | --- |
| `api.ts` | Identical to upstream. |
| `format.ts` | Differs only in formatting (trailing commas, because `web/` uses its own `.oxfmtrc.json`). The reference copy is formatted with the mobile config first, so it counts as identical. |
| `schema.ts` | Missing the `role` field that upstream added. The diff is in `ref-diff/mobile/src/shared/schema.ts.md`. |
| `store.ts` | Exists only upstream, so it is listed as missing. |

`unmatched` counts files that exist in the mobile folder but not upstream. There are none here.

Other commands:

```bash
bun run ref:diff mobile/src/shared/schema.ts   # opens VS Code's side-by-side diff
node scripts/diff-with-reference.js mobile/src/shared/schema.ts --print   # prints the diff instead
bun run ref:copy mobile/src/shared/schema.ts   # copies the upstream version over the mobile one
bun run test        # Vitest
bun run lint        # oxlint
bun run format      # oxfmt
bun run typecheck   # tsc for web and mobile
bun run build:web   # vite build
```

`ref:diff` and `ref:copy` also run as VS Code tasks on the open file (`.vscode/tasks.json`). `ref:copy` writes the formatted upstream file, so the copy lands in the mobile style. `ref-diff/` is generated, so it is ignored by git, EAS, oxlint and oxfmt.

## In a real project

Here `web/` is a plain folder so the example runs after one clone. In a real project, make the upstream a git submodule and move its pin when you start porting a change:

```bash
git submodule add <upstream-url> references/upstream
git -C references/upstream fetch && git -C references/upstream checkout <sha>
git add references/upstream && git commit -m "move the reference to the <feature> work"
```

Then point `REFERENCE_ROOT` and `prefixMap` in `scripts/ref-diff.config.js` at the submodule, and add `references` to the `SKIP` set and to the ignore files. `AGENTS.md` has the instructions to give a coding agent.
