import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { expect, it } from "vitest";
import { REPO } from "./helpers";

// Packs the package, installs the tarball into a fresh project and runs the installed CLI.
it("works after npm pack and npm install", { timeout: 120000 }, () => {
	const tmp = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "ref-diff-pack-")));
	const sh = (cmd, args, cwd, env = {}) =>
		spawnSync(cmd, args, { cwd, encoding: "utf8", env: { ...process.env, ...env } });

	const tgz = sh("npm", ["pack", "--pack-destination", tmp], REPO).stdout.trim().split("\n").pop();
	const app = path.join(tmp, "app");
	fs.mkdirSync(app);
	fs.writeFileSync(path.join(app, "package.json"), '{"name":"app","private":true}');
	const install = sh("npm", ["install", "--no-audit", "--no-fund", path.join(tmp, tgz)], app);
	expect(install.status, install.stderr).toBe(0);

	const pkg = path.join(app, "node_modules/ref-diff");
	expect(fs.readdirSync(pkg).sort()).toEqual([
		"LICENSE",
		"README.md",
		"bin",
		"package.json",
		"src",
	]);

	// The example's shared folders and config, with the config pointing at them.
	for (const dir of ["web/src/shared", "mobile/src/shared"])
		fs.cpSync(path.join(REPO, "example", dir), path.join(app, dir), { recursive: true });
	fs.copyFileSync(path.join(REPO, "example/.oxfmtrc.json"), path.join(app, ".oxfmtrc.json"));
	fs.copyFileSync(
		path.join(REPO, "example/web/.oxfmtrc.json"),
		path.join(app, "web/.oxfmtrc.json"),
	);
	fs.copyFileSync(
		path.join(REPO, "example/ref-diff.config.js"),
		path.join(app, "ref-diff.config.js"),
	);

	// oxfmt comes from this repo's dev tools; everything else is the installed package.
	const PATH = `${path.join(REPO, "node_modules/.bin")}${path.delimiter}${process.env.PATH}`;
	const res = sh("npx", ["ref-diff", "dump"], app, { PATH });
	expect(res.stderr).toBe("");
	expect(res.stdout).toContain("1 differ, 2 identical, 1 missing, 0 unmatched");
});
