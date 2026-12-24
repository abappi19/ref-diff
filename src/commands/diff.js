const path = require("node:path");
const { spawn } = require("node:child_process");
const { resolvePair } = require("../paths");
const { formatReferences } = require("../format");
const { diffPair } = require("../diff");
const { ConfigError } = require("../config");

// Opens the file next to its other side in the editor, or prints the diff with print.
function diff(ctx, file, { print = false } = {}) {
	const pair = resolvePair(ctx, path.resolve(file));
	if (!pair) throw new ConfigError(`${file} is not inside a folder listed in "map"`);
	const left = formatReferences(ctx, [pair]).get(pair.reference);
	if (print) return void process.stdout.write(diffPair(pair, left));
	const [cmd, ...args] = ctx.editor.split(" ");
	spawn(cmd, [...args, left, pair.current], { stdio: "inherit" });
}

module.exports = { diff };
