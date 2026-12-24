// Finds, loads and validates the config file, and returns the resolved context.
const fs = require("node:fs");
const path = require("node:path");
const { pathToFileURL } = require("node:url");

const FILES = [
	"ref-diff.config.js",
	"ref-diff.config.mjs",
	"ref-diff.config.cjs",
	"ref-diff.config.json",
];
const SKIP = [
	"node_modules",
	".git",
	"dist",
	"build",
	"ios",
	"android",
	".DS_Store",
	"bun.lock",
	"bun.lockb",
	"package-lock.json",
	"yarn.lock",
	"pnpm-lock.yaml",
];
const FIELDS = ["reference", "map", "out", "skip", "format", "formatConfig", "editor"];

class ConfigError extends Error {}

function findConfig(from) {
	for (let dir = from; ; dir = path.dirname(dir)) {
		const name = FILES.find((f) => fs.existsSync(path.join(dir, f)));
		if (name) return path.join(dir, name);
		if (dir === path.dirname(dir)) return null;
	}
}

async function readConfig(file) {
	if (file.endsWith(".json")) return JSON.parse(fs.readFileSync(file, "utf8"));
	const mod = await import(pathToFileURL(file).href);
	return mod.default ?? mod;
}

const isStrings = (v) => Array.isArray(v) && v.every((s) => typeof s === "string");

function validate(c, name) {
	const err = (msg) => new ConfigError(`${name}: ${msg}`);
	if (!c || typeof c !== "object" || Array.isArray(c)) throw err("the config must be an object");
	for (const key of Object.keys(c)) if (!FIELDS.includes(key)) throw err(`unknown field "${key}"`);
	if (typeof c.reference !== "string" || !c.reference)
		throw err('"reference" must be a path string');
	if (!c.map || typeof c.map !== "object" || Array.isArray(c.map) || !Object.keys(c.map).length) {
		throw err('"map" must be an object like { "src/shared": "src/shared" }');
	}
	for (const [k, v] of Object.entries(c.map))
		if (typeof v !== "string") throw err(`"map" value for "${k}" must be a string`);
	for (const key of ["out", "editor"])
		if (key in c && (typeof c[key] !== "string" || !c[key]))
			throw err(`"${key}" must be a non-empty string`);
	for (const key of ["skip", "formatConfig"])
		if (key in c && !isStrings(c[key])) throw err(`"${key}" must be an array of strings`);
	if ("format" in c && c.format !== false && (typeof c.format !== "string" || !c.format))
		throw err('"format" must be a command string or false');
}

// Turns names with * wildcards into a test on a file or folder name (or its path from the root).
function skipMatcher(patterns, root) {
	const res = patterns.map(
		(p) =>
			new RegExp(
				`^${p
					.replace(/[.+?^${}()|[\]\\]/g, "\\$&")
					.replace(/\*\*/g, "\0")
					.replace(/\*/g, "[^/]*")
					.replace(/\0/g, ".*")}$`,
			),
	);
	return (abs) => {
		const rel = path.relative(root, abs).split(path.sep).join("/");
		return res.some((re) => re.test(path.basename(abs)) || re.test(rel));
	};
}

async function loadConfig(cwd) {
	const file = findConfig(cwd);
	if (!file)
		throw new ConfigError(
			"no ref-diff.config.js (or .mjs, .cjs, .json) found. Run `ref-diff init` to create one.",
		);
	const name = path.basename(file);
	const c = await readConfig(file);
	validate(c, name);
	const root = path.dirname(file);
	const reference = path.resolve(root, c.reference);
	if (!fs.existsSync(reference))
		throw new ConfigError(`${name}: "reference" folder not found: ${reference}`);
	const formatConfig = c.formatConfig ?? [];
	for (const f of formatConfig) {
		if (!fs.existsSync(path.join(root, f)))
			throw new ConfigError(`${name}: "formatConfig" file not found: ${f}`);
	}
	const out = path.resolve(root, c.out ?? "ref-diff");
	return {
		root,
		reference,
		map: Object.entries(c.map).map(([local, ref]) => [
			path.resolve(root, local),
			path.resolve(reference, ref),
		]),
		out,
		isSkipped: skipMatcher([...(c.skip ?? SKIP), path.basename(out)], root),
		format: c.format ?? false,
		formatConfig,
		editor: c.editor ?? "code --diff",
	};
}

module.exports = { loadConfig, findConfig, ConfigError, FILES };
