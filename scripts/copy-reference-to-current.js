// Usage: node scripts/copy-reference-to-current.js <file>
// Copies the reference version (formatted with this project's config) over the current one, for files that should match exactly.
const fs = require("node:fs");
const path = require("node:path");
const { resolvePair, formatReferences } = require("./ref-diff.config");

const arg = process.argv[2];
const pair = arg && resolvePair(path.resolve(arg));
if (!pair || !fs.existsSync(pair.reference)) {
	console.error(
		"Usage: copy-reference-to-current.js <file in a mapped folder that exists in the reference>",
	);
	process.exit(1);
}

const existed = fs.existsSync(pair.current);
fs.mkdirSync(path.dirname(pair.current), { recursive: true });
// Copy the formatted version, so the file lands in this project's style.
fs.copyFileSync(formatReferences([pair]).get(pair.reference), pair.current);
console.log(`${existed ? "Overwrote" : "Created"} ${path.relative(process.cwd(), pair.current)}`);
