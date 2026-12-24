const fs = require("node:fs");
const path = require("node:path");
const { resolvePair } = require("../paths");
const { formatReferences } = require("../format");
const { ConfigError } = require("../config");

// Copies the reference version, formatted like this project, over the current file.
function copy(ctx, file) {
	const pair = resolvePair(ctx, path.resolve(file));
	if (!pair) throw new ConfigError(`${file} is not inside a folder listed in "map"`);
	if (!fs.existsSync(pair.reference))
		throw new ConfigError(`no reference file at ${pair.reference}`);
	const existed = fs.existsSync(pair.current);
	fs.mkdirSync(path.dirname(pair.current), { recursive: true });
	fs.copyFileSync(formatReferences(ctx, [pair]).get(pair.reference), pair.current);
	console.log(`${existed ? "Overwrote" : "Created"} ${path.relative(process.cwd(), pair.current)}`);
}

module.exports = { copy };
