// Usage: node scripts/generate-ref-diff.js [--clean]
// Writes one Markdown diff per differing file to ref-diff/, then prints a summary.
const fs = require("node:fs");
const path = require("node:path");
const {
	CURRENT_ROOT,
	prefixMap,
	walk,
	toReference,
	toCurrent,
	formatReferences,
	gitDiff,
} = require("./ref-diff.config");

const OUT_ROOT = path.join(CURRENT_ROOT, "ref-diff");
const rel = (file) => path.relative(CURRENT_ROOT, file);
if (process.argv.includes("--clean")) fs.rmSync(OUT_ROOT, { recursive: true, force: true });

const both = [];
const missing = []; // only in the reference
const unmatched = []; // only in the current project
for (const [current, reference] of Object.entries(prefixMap)) {
	for (const file of walk(current)) {
		const ref = toReference(file);
		(fs.existsSync(ref) ? both : unmatched).push({ reference: ref, current: file });
	}
	for (const file of walk(reference)) {
		if (!fs.existsSync(toCurrent(file))) missing.push(toCurrent(file));
	}
}

const formatted = formatReferences(both);
let differ = 0;
for (const pair of both) {
	const left = formatted.get(pair.reference);
	const diff = gitDiff(left, pair.current).replaceAll(
		left.replace(/^\//, ""),
		pair.reference.replace(/^\//, ""),
	);
	if (!diff) continue;
	differ++;
	const out = path.join(OUT_ROOT, `${rel(pair.current)}.md`);
	fs.mkdirSync(path.dirname(out), { recursive: true });
	fs.writeFileSync(
		out,
		`# ${rel(pair.current)}\n\n- reference: ${pair.reference}\n- current: ${pair.current}\n\n\`\`\`diff\n${diff}\`\`\`\n`,
	);
	console.log(`differ    ${rel(pair.current)}`);
}
for (const file of missing) console.log(`missing   ${rel(file)}`);
for (const { current } of unmatched) console.log(`unmatched ${rel(current)}`);
console.log(
	`${differ} differ, ${both.length - differ} identical, ${missing.length} missing, ${unmatched.length} unmatched`,
);
