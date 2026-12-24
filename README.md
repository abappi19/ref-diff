# ref-diff

ref-diff compares a copy of shared code against the upstream project it came from. It formats the upstream files the way your project formats them first, so the diff shows real changes and not whitespace or quote style.

It is the tool from the blog post [Porting a Live Web App to Mobile While It Kept Changing](https://abappi19.axonpack.dev/blogs/porting-a-live-web-app-to-mobile-while-it-kept-changing). The `example/` folder has a small web app and a mobile app with a drifted copy of its shared code, so you can try it.

It is plain Node 18 or newer. It has no dependencies and no build step, and it needs `git` on your PATH.

## Install

```bash
npm i -D ref-diff
```

You can also install from GitHub, at a tag, or from a release file:

```bash
npm i -D github:abappi19/ref-diff
npm i -D github:abappi19/ref-diff#v0.1.1
npm i -D https://github.com/abappi19/ref-diff/releases/download/v0.1.1/ref-diff-0.1.1.tgz
```

`bun add -d`, `pnpm add -D` and `yarn add -D` take the same sources.

## Set up in 30 seconds

```bash
npx ref-diff init
```

This writes a starter `ref-diff.config.js`. Point `reference` at the upstream project and list the folders that were copied in `map`:

```js
const { defineConfig } = require("ref-diff");

module.exports = defineConfig({
	reference: "references/upstream",
	map: { "src/shared": "src/shared" },
	format: "oxfmt",
	formatConfig: [".oxfmtrc.json"],
});
```

Then run `npx ref-diff dump`.

## Config

The config file sits in the project root and is named `ref-diff.config.js`, `.mjs`, `.cjs` or `.json`. ref-diff looks in the current folder and then in each parent. A wrong or unknown field stops the run with an error that names the field.

| Field          | Default                                                                                         | What it does                                                                                                                                                                                             |
| -------------- | ----------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `reference`    | required                                                                                        | Path to the upstream root, relative to the config file.                                                                                                                                                  |
| `map`          | required                                                                                        | Ordered `{ localDir: referenceDir }`. `localDir` is relative to the project root and `referenceDir` to `reference`. The first match wins, so put specific folders before a catch-all such as `".": "."`. |
| `out`          | `"ref-diff"`                                                                                    | Folder `dump` writes to.                                                                                                                                                                                 |
| `skip`         | `node_modules`, `.git`, `dist`, `build`, `ios`, `android`, `.DS_Store` and the common lockfiles | File and folder names to skip, with `*` wildcards. Setting it replaces the defaults.                                                                                                                     |
| `format`       | `false`                                                                                         | A command run once in a temp folder over the formatted copies of the reference files, for example `"oxfmt"`. `false` turns formatting off.                                                               |
| `formatConfig` | `[]`                                                                                            | Project files copied into that temp folder first, for example `[".prettierrc"]`.                                                                                                                         |
| `editor`       | `"code --diff"`                                                                                 | Command that opens a side-by-side diff for `ref-diff diff`.                                                                                                                                              |

The temp copies sit at the path the file has in your project, not the upstream path. That way the formatter's ignore rules match the way they do for your real files. Commands in `format` find tools in your project's `node_modules/.bin`.

Formatter examples:

```js
format: "oxfmt", formatConfig: [".oxfmtrc.json"]
format: "prettier --write .", formatConfig: [".prettierrc"]
format: "biome format --write .", formatConfig: ["biome.json"]
```

## Commands

| Command                             | What it does                                                                                                                                                 |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `ref-diff dump [--clean] [--check]` | Writes one Markdown diff per changed file to `out` and prints a summary. `--clean` empties `out` first. `--check` exits 1 if any file differs or is missing. |
| `ref-diff diff <file> [--print]`    | Opens a file, from either side or a generated `.md` dump file, next to its counterpart in the editor. `--print` writes the diff to stdout.                   |
| `ref-diff copy <file>`              | Copies the upstream version over the local file, formatted with your command. It also accepts a generated `.md` dump file.                                   |
| `ref-diff init`                     | Writes a starter config. It refuses to overwrite one.                                                                                                        |
| `--help`, `--version`               |                                                                                                                                                              |

The exit code is 0 on success and 1 for a usage or config error.

`dump` prints one line per file that differs (`differ`), exists only upstream (`missing`) or exists only locally (`unmatched`), then a summary. In the example:

```
differ    mobile/src/shared/schema.ts
missing   mobile/src/shared/store.ts
1 differ, 2 identical, 1 missing, 0 unmatched
```

Add `ref-diff/` (or your `out` folder) to `.gitignore`, and to your lint, format and build-upload ignore files.

## In CI

```yaml
- run: npx ref-diff dump --check
```

The step fails when a copied file differs from upstream or an upstream file has no copy. Files that exist only locally do not fail it.

## Pin the upstream with a submodule

A submodule pins the reference to a commit, so a diff always compares against a known upstream version. Move the pin when you start porting a change:

```bash
git submodule add <upstream-url> references/upstream
git -C references/upstream fetch && git -C references/upstream checkout <sha>
git add references/upstream && git commit -m "move the reference to the <feature> work"
```

## VS Code tasks and agents

Put this in `.vscode/tasks.json`. `Diff with reference` and `Copy reference to current` run on the open file, which can be a source file from either side or a generated file in `ref-diff/`. The other three run `dump`.

```json
{
	"version": "2.0.0",
	"tasks": [
		{
			"label": "Diff with reference",
			"type": "shell",
			"command": "npx",
			"args": ["ref-diff", "diff", "${file}"],
			"problemMatcher": [],
			"presentation": {
				"reveal": "silent",
				"close": true,
				"panel": "shared"
			}
		},
		{
			"label": "Copy reference to current",
			"type": "shell",
			"command": "npx",
			"args": ["ref-diff", "copy", "${file}"],
			"problemMatcher": [],
			"presentation": {
				"reveal": "silent",
				"close": true,
				"panel": "shared"
			}
		},
		{
			"label": "Dump reference diffs",
			"type": "shell",
			"command": "npx",
			"args": ["ref-diff", "dump"],
			"problemMatcher": [],
			"presentation": {
				"reveal": "always",
				"panel": "shared"
			}
		},
		{
			"label": "Dump reference diffs (clean)",
			"type": "shell",
			"command": "npx",
			"args": ["ref-diff", "dump", "--clean"],
			"problemMatcher": [],
			"presentation": {
				"reveal": "always",
				"panel": "shared"
			}
		},
		{
			"label": "Check reference diffs",
			"type": "shell",
			"command": "npx",
			"args": ["ref-diff", "dump", "--check"],
			"problemMatcher": [],
			"presentation": {
				"reveal": "always",
				"panel": "shared"
			}
		}
	]
}
```

`AGENTS.md` is sample text to give a coding agent so it knows where the reference is and what counts as a real difference.

## Example

```bash
cd example
bun install
bun run ref-diff
```

The example's `web/` is a plain folder instead of a submodule so it runs after one clone. In `mobile/src/shared`, `api.ts` is identical to upstream, `format.ts` differs only in trailing commas (so it counts as identical after formatting), `schema.ts` lacks the `role` field upstream added, and `store.ts` exists only upstream.

## Development

```bash
bun install
bun run test    # Vitest, including a real npm pack and install
bun run lint    # oxlint
bun run format  # oxfmt
```
