const { spawnSync } = require("node:child_process");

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

// Diff a formatted reference copy against the current file, with the real reference path in the output.
const diffPair = (pair, formatted) =>
	gitDiff(formatted, pair.current).replaceAll(
		formatted.replace(/^\//, ""),
		pair.reference.replace(/^\//, ""),
	);

module.exports = { gitDiff, diffPair };
