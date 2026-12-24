const fs = require("node:fs");
const path = require("node:path");

// Yields every file under dir, except skipped names and the folders in `except`.
function* walk(ctx, dir, except = []) {
	if (!fs.existsSync(dir)) return;
	for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
		const full = path.join(dir, entry.name);
		if (ctx.isSkipped(full) || except.includes(full)) continue;
		if (entry.isDirectory()) yield* walk(ctx, full, except);
		else if (entry.isFile()) yield full;
	}
}

module.exports = { walk };
