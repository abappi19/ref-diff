import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

export const REPO = path.resolve(__dirname, "..");
export const BIN = path.join(REPO, "bin/ref-diff.js");
const EXAMPLE = path.join(REPO, "example");

// A throwaway copy of the example (config, formatter config and both shared folders).
// node_modules holds links to this repo and to its dev tools, so `oxfmt` and `require("ref-diff")` resolve.
const roots = [];
process.on("exit", () => roots.forEach((r) => fs.rmSync(r, { recursive: true, force: true })));

export function project() {
	const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "ref-diff-test-")));
	roots.push(root);
	for (const dir of ["web/src/shared", "mobile/src/shared"])
		fs.cpSync(path.join(EXAMPLE, dir), path.join(root, dir), { recursive: true });
	for (const f of ["ref-diff.config.js", ".oxfmtrc.json", "web/.oxfmtrc.json"])
		fs.copyFileSync(path.join(EXAMPLE, f), path.join(root, f));
	fs.mkdirSync(path.join(root, "node_modules"));
	fs.symlinkSync(path.join(REPO, "node_modules/.bin"), path.join(root, "node_modules/.bin"));
	fs.symlinkSync(REPO, path.join(root, "node_modules/ref-diff"));
	return root;
}

export const run = (cwd, ...args) => spawnSync("node", [BIN, ...args], { cwd, encoding: "utf8" });
export const write = (root, file, text) => {
	fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
	fs.writeFileSync(path.join(root, file), text);
};
