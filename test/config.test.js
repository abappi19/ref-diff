import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { project, run, write } from "./helpers";

const bare = () => {
	const root = project();
	fs.rmSync(path.join(root, "ref-diff.config.js"));
	return root;
};
const OBJ =
	'{ reference: "web", map: { "mobile/src/shared": "src/shared" }, format: "oxfmt", formatConfig: [".oxfmtrc.json"] }';
const EXPECTED = "1 differ, 2 identical, 1 missing, 0 unmatched";

describe("config files", () => {
	const cases = {
		"ref-diff.config.js": `module.exports = ${OBJ};`,
		"ref-diff.config.cjs": `module.exports = ${OBJ};`,
		"ref-diff.config.mjs": `export default ${OBJ};`,
		"ref-diff.config.json": JSON.stringify({
			reference: "web",
			map: { "mobile/src/shared": "src/shared" },
			format: "oxfmt",
			formatConfig: [".oxfmtrc.json"],
		}),
	};
	for (const [name, body] of Object.entries(cases)) {
		it(`loads ${name}`, () => {
			const root = bare();
			write(root, name, body);
			expect(run(root, "dump").stdout).toContain(EXPECTED);
		});
	}

	it("finds the config from a subfolder", () => {
		const root = project();
		expect(run(path.join(root, "mobile"), "dump").stdout).toContain(EXPECTED);
	});

	it("honours out and skip", () => {
		const root = bare();
		write(
			root,
			"ref-diff.config.json",
			JSON.stringify({
				reference: "web",
				map: { "mobile/src/shared": "src/shared" },
				out: "diffs",
				skip: ["store.ts"],
				format: "oxfmt",
				formatConfig: [".oxfmtrc.json"],
			}),
		);
		expect(run(root, "dump").stdout).toContain("1 differ, 2 identical, 0 missing, 0 unmatched");
		expect(fs.existsSync(path.join(root, "diffs/mobile/src/shared/schema.ts.md"))).toBe(true);
	});
});

describe("validation", () => {
	const bad = {
		"a missing reference": [{ map: { a: "b" } }, '"reference"'],
		"an empty map": [{ reference: "web", map: {} }, '"map"'],
		"a non-string map value": [{ reference: "web", map: { a: 1 } }, '"map" value for "a"'],
		"a bad skip": [{ reference: "web", map: { a: "b" }, skip: "x" }, '"skip"'],
		"a bad format": [{ reference: "web", map: { a: "b" }, format: true }, '"format"'],
		"an unknown field": [
			{ reference: "web", map: { a: "b" }, formt: "x" },
			'unknown field "formt"',
		],
		"a missing reference folder": [
			{ reference: "nope", map: { a: "b" } },
			'"reference" folder not found',
		],
		"a missing formatConfig file": [
			{ reference: "web", map: { a: "b" }, formatConfig: [".nope"] },
			'"formatConfig" file not found: .nope',
		],
	};
	for (const [name, [config, message]] of Object.entries(bad)) {
		it(`names the field for ${name}`, () => {
			const root = bare();
			write(root, "ref-diff.config.json", JSON.stringify(config));
			const res = run(root, "dump");
			expect(res.status).toBe(1);
			expect(res.stderr).toContain(message);
			expect(res.stderr).toContain("ref-diff.config.json");
		});
	}

	it("says so when there is no config", () => {
		const res = run(bare(), "dump");
		expect(res.status).toBe(1);
		expect(res.stderr).toContain("ref-diff init");
	});

	it("rejects unknown commands and a missing file argument", () => {
		const root = project();
		expect(run(root, "nope").status).toBe(1);
		expect(run(root, "diff").status).toBe(1);
	});
});

describe("format", () => {
	it("format: false diffs the raw reference", () => {
		const root = bare();
		write(
			root,
			"ref-diff.config.json",
			JSON.stringify({
				reference: "web",
				map: { "mobile/src/shared": "src/shared" },
				format: false,
			}),
		);
		expect(run(root, "dump").stdout).toContain("2 differ, 1 identical, 1 missing, 0 unmatched");
	});

	it("runs any command, with the config files copied next to the copies", () => {
		const root = bare();
		for (const dir of ["web/src/shared", "mobile/src/shared"])
			fs.rmSync(path.join(root, dir), { recursive: true });
		// A stand-in for `prettier --write .`: it only works if its config file is in the temp folder.
		const script = path.join(root, "fake-prettier.js");
		write(
			root,
			"fake-prettier.js",
			'const fs = require("fs"); const { suffix } = JSON.parse(fs.readFileSync(".fakerc", "utf8")); for (const f of fs.readdirSync(".", { recursive: true })) if (f.endsWith(".ts")) fs.appendFileSync(f, suffix);',
		);
		write(root, ".fakerc", '{"suffix":"// formatted\\n"}');
		write(root, "web/src/shared/api.ts", "export const a = 1;\n");
		write(root, "mobile/src/shared/api.ts", "export const a = 1;\n// formatted\n");
		const config = {
			reference: "web",
			map: { "mobile/src/shared": "src/shared" },
			format: `node ${script}`,
			formatConfig: [".fakerc"],
		};
		write(root, "ref-diff.config.json", JSON.stringify(config));
		expect(run(root, "dump").stdout).toContain("0 differ, 1 identical, 0 missing, 0 unmatched");
		write(root, "ref-diff.config.json", JSON.stringify({ ...config, format: false }));
		expect(run(root, "dump").stdout).toContain("1 differ, 0 identical, 0 missing, 0 unmatched");
	});

	it("reports a format command that does not exist", () => {
		const root = bare();
		write(
			root,
			"ref-diff.config.json",
			JSON.stringify({
				reference: "web",
				map: { "mobile/src/shared": "src/shared" },
				format: "no-such-formatter-xyz",
			}),
		);
		const res = run(root, "dump");
		expect(res.status).toBe(1);
		expect(res.stderr).toContain("not found");
	});
});

describe("init", () => {
	it("writes a CommonJS starter, then refuses to overwrite", () => {
		const root = bare();
		fs.rmSync(path.join(root, "web"), { recursive: true });
		const res = run(root, "init");
		expect(res.status).toBe(0);
		const text = fs.readFileSync(path.join(root, "ref-diff.config.js"), "utf8");
		expect(text).toContain('require("ref-diff")');
		expect(run(root, "init").status).toBe(1);
	});

	it("writes ESM when package.json says type module", () => {
		const root = bare();
		write(root, "package.json", '{"type":"module"}');
		run(root, "init");
		expect(fs.readFileSync(path.join(root, "ref-diff.config.js"), "utf8")).toContain(
			"export default defineConfig",
		);
	});

	it("writes a starter that loads (and fails only on the reference folder)", () => {
		const root = bare();
		run(root, "init");
		const res = run(root, "dump");
		expect(res.stderr).toContain('"reference" folder not found');
	});
});

describe("cli", () => {
	it("prints help and the version", () => {
		expect(run(project(), "--help").stdout).toContain("Usage: ref-diff");
		expect(run(project(), "--version").stdout.trim()).toBe(
			JSON.parse(fs.readFileSync(path.join(__dirname, "../package.json"), "utf8")).version,
		);
	});
});
