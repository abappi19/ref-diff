const fs = require("node:fs");
const path = require("node:path");
const { toReference, toCurrent } = require("../paths");
const { walk } = require("../walk");
const { formatReferences } = require("../format");
const { diffPair } = require("../diff");

// Writes one Markdown diff per differing file to ctx.out and prints a summary.
// Returns the counts; with check, the exit code is 1 when anything differs or is missing.
function dump(ctx, { clean = false, check = false } = {}) {
	const rel = (file) => path.relative(ctx.root, file);
	if (clean) fs.rmSync(ctx.out, { recursive: true, force: true });

	const both = [];
	const missing = []; // only in the reference
	const unmatched = []; // only in the current project
	const seen = new Set();
	for (const [current, reference] of ctx.map) {
		for (const file of walk(ctx, current, [ctx.reference])) {
			if (seen.has(file)) continue;
			seen.add(file);
			const ref = toReference(ctx, file);
			(fs.existsSync(ref) ? both : unmatched).push({ reference: ref, current: file });
		}
		for (const file of walk(ctx, reference, [ctx.out])) {
			const cur = toCurrent(ctx, file);
			if (seen.has(cur)) continue;
			seen.add(cur);
			if (!fs.existsSync(cur)) missing.push(cur);
		}
	}

	const formatted = formatReferences(ctx, both);
	let differ = 0;
	for (const pair of both) {
		const diff = diffPair(pair, formatted.get(pair.reference));
		if (!diff) continue;
		differ++;
		const out = path.join(ctx.out, `${rel(pair.current)}.md`);
		fs.mkdirSync(path.dirname(out), { recursive: true });
		fs.writeFileSync(
			out,
			`# ${rel(pair.current)}\n\n- reference: ${pair.reference}\n- current: ${pair.current}\n\n\`\`\`diff\n${diff}\`\`\`\n`,
		);
		console.log(`differ    ${rel(pair.current)}`);
	}
	for (const file of missing) console.log(`missing   ${rel(file)}`);
	for (const { current } of unmatched) console.log(`unmatched ${rel(current)}`);
	const identical = both.length - differ;
	console.log(
		`${differ} differ, ${identical} identical, ${missing.length} missing, ${unmatched.length} unmatched`,
	);
	return {
		differ,
		identical,
		missing: missing.length,
		unmatched: unmatched.length,
		code: check && (differ || missing.length) ? 1 : 0,
	};
}

module.exports = { dump };
