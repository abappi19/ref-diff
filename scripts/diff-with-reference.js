// Usage: node scripts/diff-with-reference.js <file> [--print]
// Opens the file next to its other side in VS Code. --print writes the diff to stdout instead.
const path = require("node:path");
const { spawn } = require("node:child_process");
const { resolvePair, formatReferences, gitDiff } = require("./ref-diff.config");

const arg = process.argv.slice(2).find((a) => !a.startsWith("--"));
const pair = arg && resolvePair(path.resolve(arg));
if (!pair) {
	console.error("Usage: diff-with-reference.js <file in a mapped folder> [--print]");
	process.exit(1);
}

const left = formatReferences([pair]).get(pair.reference);
if (process.argv.includes("--print")) {
	// Show the real reference path, not the temp copy.
	process.stdout.write(
		gitDiff(left, pair.current).replaceAll(
			left.replace(/^\//, ""),
			pair.reference.replace(/^\//, ""),
		),
	);
} else {
	spawn("code", ["--diff", left, pair.current], { stdio: "inherit" });
}
