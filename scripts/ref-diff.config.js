// The folder map and the helpers every script shares.
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync } = require("node:child_process");

const CURRENT_ROOT = path.resolve(__dirname, "..");
// In a real project this folder is a git submodule pinned to the upstream commit.
const REFERENCE_ROOT = path.join(CURRENT_ROOT, "web");

// Current folder -> reference folder. The first match wins, so list specific entries first.
const prefixMap = {
	[path.join(CURRENT_ROOT, "mobile/src/shared")]: path.join(REFERENCE_ROOT, "src/shared"),
};

const SKIP = new Set(["node_modules", ".git", "dist", "build", "ios", "android", "ref-diff"]);

const underOrEqual = (file, base) =>
	file === base || file.startsWith(base.replace(/\/+$/, "") + path.sep);

function toReference(file) {
	for (const [current, reference] of Object.entries(prefixMap)) {
		if (underOrEqual(file, current)) return path.join(reference, path.relative(current, file));
	}
	return null;
}

function toCurrent(file) {
	for (const [current, reference] of Object.entries(prefixMap)) {
		if (underOrEqual(file, reference)) return path.join(current, path.relative(reference, file));
	}
	return null;
}

// The reference sits inside the current root, so check the reference root first.
function resolvePair(file) {
	const fromReference = underOrEqual(file, REFERENCE_ROOT);
	const reference = fromReference ? file : toReference(file);
	const current = fromReference ? toCurrent(file) : file;
	return reference && current ? { reference, current } : null;
}

function* walk(dir) {
	if (!fs.existsSync(dir)) return;
	for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
		const full = path.join(dir, entry.name);
		if (entry.isDirectory() && !SKIP.has(entry.name)) yield* walk(full);
		else if (entry.isFile()) yield full;
	}
}

// Copy each reference file to the path it would have in the current project, format the
// copies with this project's config in one run, and return reference path -> formatted copy.
function formatReferences(pairs) {
	const root = fs.mkdtempSync(path.join(os.tmpdir(), "ref-diff-"));
	fs.copyFileSync(path.join(CURRENT_ROOT, ".oxfmtrc.json"), path.join(root, ".oxfmtrc.json"));
	const formatted = new Map();
	for (const { reference, current } of pairs) {
		const dest = path.join(root, path.relative(CURRENT_ROOT, current));
		fs.mkdirSync(path.dirname(dest), { recursive: true });
		fs.copyFileSync(reference, dest);
		formatted.set(reference, dest);
	}
	spawnSync(
		path.join(CURRENT_ROOT, "node_modules/.bin/oxfmt"),
		["--no-error-on-unmatched-pattern"],
		{
			cwd: root,
			stdio: "ignore",
		},
	);
	return formatted;
}

// "" when identical, the unified diff when they differ.
function gitDiff(left, right) {
	const res = spawnSync("git", ["diff", "--no-index", "--no-color", "--", left, right], {
		encoding: "utf8",
		maxBuffer: 64 * 1024 * 1024,
	});
	if (res.status === 0) return "";
	if (res.status === 1) return res.stdout;
	throw new Error(res.stderr || `git diff failed for ${right}`);
}

module.exports = {
	CURRENT_ROOT,
	REFERENCE_ROOT,
	prefixMap,
	underOrEqual,
	toReference,
	toCurrent,
	resolvePair,
	walk,
	formatReferences,
	gitDiff,
};
