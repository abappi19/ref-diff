const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const { ConfigError } = require("./config");

// Copy each reference file to the path it would have in the current project, run the format
// command once over the copies, and return reference path -> formatted copy.
// The copy sits at the current path so the formatter's ignore rules match as they do for real files.
function formatReferences(ctx, pairs) {
	const formatted = new Map();
	if (!ctx.format) {
		for (const { reference } of pairs) formatted.set(reference, reference);
		return formatted;
	}
	const root = fs.mkdtempSync(path.join(os.tmpdir(), "ref-diff-"));
	for (const f of ctx.formatConfig) {
		fs.mkdirSync(path.dirname(path.join(root, f)), { recursive: true });
		fs.copyFileSync(path.join(ctx.root, f), path.join(root, f));
	}
	for (const { reference, current } of pairs) {
		const dest = path.join(root, path.relative(ctx.root, current));
		fs.mkdirSync(path.dirname(dest), { recursive: true });
		fs.copyFileSync(reference, dest);
		formatted.set(reference, dest);
	}
	const bin = path.join(ctx.root, "node_modules/.bin");
	const res = spawnSync(ctx.format, {
		cwd: root,
		shell: true,
		stdio: "ignore",
		env: { ...process.env, PATH: `${bin}${path.delimiter}${process.env.PATH}` },
	});
	// A formatter that exits 1 on files it can't parse is fine; those files stay raw.
	if (res.status === 127) throw new ConfigError(`"format" command not found: ${ctx.format}`);
	return formatted;
}

module.exports = { formatReferences };
