import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { project, run, write } from "./helpers";

const load = async (root) => (await import("../src/config.js")).loadConfig(root);
const paths = () => import("../src/paths.js");

describe("prefix map", () => {
	it("maps current to reference and back", async () => {
		const root = project();
		const ctx = await load(root);
		const { toReference, toCurrent } = await paths();
		const cur = path.join(root, "mobile/src/shared/api.ts");
		const ref = path.join(root, "web/src/shared/api.ts");
		expect(toReference(ctx, cur)).toBe(ref);
		expect(toCurrent(ctx, ref)).toBe(cur);
		expect(toReference(ctx, path.join(root, "mobile/App.tsx"))).toBeNull();
	});

	it("resolves a reference file that sits under the current root", async () => {
		const root = project();
		write(root, "ref-diff.config.js", 'module.exports = { reference: "web", map: { ".": "." } };');
		const ctx = await load(root);
		const { resolvePair } = await paths();
		const ref = path.join(root, "web/src/shared/api.ts");
		const cur = path.join(root, "src/shared/api.ts");
		expect(resolvePair(ctx, ref)).toEqual({ reference: ref, current: cur });
		expect(resolvePair(ctx, cur)).toEqual({ reference: ref, current: cur });
	});

	it("lets the first matching entry win", async () => {
		const root = project();
		write(
			root,
			"ref-diff.config.js",
			'module.exports = { reference: "web", map: { "a": "x", ".": "." } };',
		);
		const { toReference } = await paths();
		const ctx = await load(root);
		expect(toReference(ctx, path.join(root, "a/f.ts"))).toBe(path.join(root, "web/x/f.ts"));
		expect(toReference(ctx, path.join(root, "b/f.ts"))).toBe(path.join(root, "web/b/f.ts"));
	});
});

describe("dump", () => {
	it("reports the seeded drift", () => {
		const root = project();
		const res = run(root, "dump", "--clean");
		expect(res.status).toBe(0);
		expect(res.stdout).toContain("differ    mobile/src/shared/schema.ts");
		expect(res.stdout).toContain("missing   mobile/src/shared/store.ts");
		expect(res.stdout).toContain("1 differ, 2 identical, 1 missing, 0 unmatched");
		expect(fs.existsSync(path.join(root, "ref-diff/mobile/src/shared/schema.ts.md"))).toBe(true);
	});

	it("counts a formatting-only difference as identical", () => {
		const root = project();
		const mobile = fs.readFileSync(path.join(root, "mobile/src/shared/format.ts"), "utf8");
		expect(mobile).not.toBe(fs.readFileSync(path.join(root, "web/src/shared/format.ts"), "utf8"));
		expect(run(root, "dump", "--clean").stdout).not.toContain("format.ts");
	});

	it("--clean removes stale output", () => {
		const root = project();
		write(root, "ref-diff/old/gone.ts.md", "stale");
		run(root, "dump");
		expect(fs.existsSync(path.join(root, "ref-diff/old/gone.ts.md"))).toBe(true);
		run(root, "dump", "--clean");
		expect(fs.existsSync(path.join(root, "ref-diff/old/gone.ts.md"))).toBe(false);
	});

	it("--check exits 1 only when something differs", () => {
		const root = project();
		expect(run(root, "dump").status).toBe(0);
		expect(run(root, "dump", "--check").status).toBe(1);
		fs.copyFileSync(
			path.join(root, "web/src/shared/api.ts"),
			path.join(root, "web/src/shared/store.ts"),
		);
		for (const f of ["schema.ts", "store.ts"]) run(root, "copy", `mobile/src/shared/${f}`);
		const res = run(root, "dump", "--check");
		expect(res.stdout).toContain("0 differ, 4 identical, 0 missing, 0 unmatched");
		expect(res.status).toBe(0);
	});
});

describe("single file", () => {
	it("--print shows the diff for a file from either side", () => {
		const root = project();
		const cur = run(root, "diff", path.join(root, "mobile/src/shared/schema.ts"), "--print").stdout;
		const ref = run(root, "diff", path.join(root, "web/src/shared/schema.ts"), "--print").stdout;
		expect(cur).toContain('-	role: z.enum(["admin", "member"]),');
		expect(ref).toBe(cur);
	});

	it("copy makes a file identical", () => {
		const root = project();
		expect(run(root, "copy", "mobile/src/shared/schema.ts").status).toBe(0);
		expect(run(root, "diff", "mobile/src/shared/schema.ts", "--print").stdout).toBe("");
	});

	it("accepts a dump file for diff and copy", () => {
		const root = project();
		run(root, "dump", "--clean");
		const dumpFile = "ref-diff/mobile/src/shared/schema.ts.md";
		const viaDump = run(root, "diff", dumpFile, "--print").stdout;
		expect(viaDump).toBe(run(root, "diff", "mobile/src/shared/schema.ts", "--print").stdout);
		expect(viaDump).toContain("role");
		expect(run(root, "copy", dumpFile).stdout).toContain("Overwrote mobile/src/shared/schema.ts");
		expect(run(root, "diff", "mobile/src/shared/schema.ts", "--print").stdout).toBe("");
	});

	it("rejects a file outside the map", () => {
		const res = run(project(), "diff", "web/index.html", "--print");
		expect(res.status).toBe(1);
	});
});
