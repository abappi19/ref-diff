// Maps a path in the current project to its upstream path and back. ctx comes from loadConfig.
const path = require("node:path");

const underOrEqual = (file, base) =>
	file === base || file.startsWith(base.replace(/\/+$/, "") + path.sep);

function toReference(ctx, file) {
	for (const [current, reference] of ctx.map) {
		if (underOrEqual(file, current)) return path.join(reference, path.relative(current, file));
	}
	return null;
}

function toCurrent(ctx, file) {
	for (const [current, reference] of ctx.map) {
		if (underOrEqual(file, reference)) return path.join(current, path.relative(reference, file));
	}
	return null;
}

// A generated dump file (<out>/<path>.md) stands for the source file at <path>.
const toSource = (ctx, file) =>
	underOrEqual(file, ctx.out) && file.endsWith(".md")
		? path.join(ctx.root, path.relative(ctx.out, file).slice(0, -3))
		: file;

// The reference can sit inside the current root, so check the reference root first.
function resolvePair(ctx, input) {
	const file = toSource(ctx, input);
	const fromReference = underOrEqual(file, ctx.reference);
	const reference = fromReference ? file : toReference(ctx, file);
	const current = fromReference ? toCurrent(ctx, file) : file;
	return reference && current ? { reference, current } : null;
}

module.exports = { underOrEqual, toReference, toCurrent, resolvePair };
