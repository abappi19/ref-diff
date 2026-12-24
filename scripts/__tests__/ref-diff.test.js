import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeEach, describe, expect, it } from "vitest";

const REAL = path.resolve(__dirname, "../..");
let root;

// A throwaway copy of the repo, so tests can edit files. Roots come from __dirname, so it just works.
beforeEach(() => {
	root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "ref-diff-test-")));
	for (const dir of ["scripts", "web/src/shared", "mobile/src/shared"]) {
		fs.cpSync(path.join(REAL, dir), path.join(root, dir), { recursive: true });
	}
	for (const file of [".oxfmtrc.json", "web/.oxfmtrc.json"])
		fs.copyFileSync(path.join(REAL, file), path.join(root, file));
	fs.symlinkSync(path.join(REAL, "node_modules"), path.join(root, "node_modules"));
});
afterAll(() => fs.rmSync(root, { recursive: true, force: true }));

const node = (script, ...args) =>
	spawnSync("node", [path.join(root, "scripts", script), ...args], { encoding: "utf8" });
const dump = (...args) => node("generate-ref-diff.js", ...args).stdout;
const config = () => require(path.join(root, "scripts/ref-diff.config.js"));

describe("prefix map", () => {
	it("maps current to reference and back", () => {
		const { toReference, toCurrent } = config();
		const cur = path.join(root, "mobile/src/shared/api.ts");
		const ref = path.join(root, "web/src/shared/api.ts");
		expect(toReference(cur)).toBe(ref);
		expect(toCurrent(ref)).toBe(cur);
		expect(toReference(path.join(root, "mobile/App.tsx"))).toBeNull();
	});

	it("resolves a reference file that sits under the current root", () => {
		const { resolvePair } = config();
		const cur = path.join(root, "mobile/src/shared/api.ts");
		const ref = path.join(root, "web/src/shared/api.ts");
		expect(resolvePair(ref)).toEqual({ reference: ref, current: cur });
		expect(resolvePair(cur)).toEqual({ reference: ref, current: cur });
	});
});

describe("bulk run", () => {
	it("reports the seeded drift", () => {
		const out = dump("--clean");
		expect(out).toContain("differ    mobile/src/shared/schema.ts");
		expect(out).toContain("missing   mobile/src/shared/store.ts");
		expect(out).toContain("1 differ, 2 identical, 1 missing, 0 unmatched");
		expect(fs.existsSync(path.join(root, "ref-diff/mobile/src/shared/schema.ts.md"))).toBe(true);
	});

	it("counts a formatting-only difference as identical", () => {
		const file = path.join(root, "mobile/src/shared/format.ts");
		expect(fs.readFileSync(file, "utf8")).not.toBe(
			fs.readFileSync(path.join(root, "web/src/shared/format.ts"), "utf8"),
		);
		expect(dump("--clean")).not.toContain("format.ts");
	});

	it("--clean removes stale output", () => {
		const stale = path.join(root, "ref-diff/old/gone.ts.md");
		fs.mkdirSync(path.dirname(stale), { recursive: true });
		fs.writeFileSync(stale, "stale");
		dump();
		expect(fs.existsSync(stale)).toBe(true);
		dump("--clean");
		expect(fs.existsSync(stale)).toBe(false);
	});
});

describe("single file", () => {
	it("--print shows the diff for a file from either side", () => {
		const cur = node(
			"diff-with-reference.js",
			path.join(root, "mobile/src/shared/schema.ts"),
			"--print",
		).stdout;
		const ref = node(
			"diff-with-reference.js",
			path.join(root, "web/src/shared/schema.ts"),
			"--print",
		).stdout;
		expect(cur).toContain('-	role: z.enum(["admin", "member"]),');
		expect(ref).toBe(cur);
	});

	it("copy-back makes a file identical", () => {
		const cur = path.join(root, "mobile/src/shared/schema.ts");
		expect(node("copy-reference-to-current.js", cur).status).toBe(0);
		expect(node("diff-with-reference.js", cur, "--print").stdout).toBe("");
	});
});
