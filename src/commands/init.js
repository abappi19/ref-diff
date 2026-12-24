const fs = require("node:fs");
const path = require("node:path");
const { ConfigError, findConfig } = require("../config");

const BODY = `{
	// Path to the upstream project (a folder or a git submodule).
	reference: "references/upstream",
	// Ordered { localDir: referenceDir }. The first match wins.
	map: { "src/shared": "src/shared" },
	// Format the reference copies before diffing, e.g. "oxfmt", "prettier --write ." or "biome format --write .".
	// format: "prettier --write .",
	// formatConfig: [".prettierrc"],
}`;

// Writes a starter ref-diff.config.js, as ESM or CommonJS to match the project.
function init(cwd) {
	if (findConfig(cwd)) throw new ConfigError("a ref-diff config already exists");
	const pkg = path.join(cwd, "package.json");
	const esm = fs.existsSync(pkg) && JSON.parse(fs.readFileSync(pkg, "utf8")).type === "module";
	const head = esm
		? 'import { defineConfig } from "ref-diff";'
		: 'const { defineConfig } = require("ref-diff");';
	const file = path.join(cwd, "ref-diff.config.js");
	fs.writeFileSync(
		file,
		`${head}\n\n${esm ? "export default" : "module.exports ="} defineConfig(${BODY});\n`,
	);
	console.log(`Created ${path.relative(cwd, file) || file}. Edit "reference" and "map".`);
}

module.exports = { init };
