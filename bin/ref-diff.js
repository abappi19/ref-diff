#!/usr/bin/env node
const { loadConfig, ConfigError } = require("../src/config");
const { dump } = require("../src/commands/dump");
const { diff } = require("../src/commands/diff");
const { copy } = require("../src/commands/copy");
const { init } = require("../src/commands/init");

const HELP = `Usage: ref-diff <command> [options]

Commands:
  dump [--clean] [--check]   Write one Markdown diff per changed file to the out folder
                             --clean removes old output first; --check exits 1 if anything differs or is missing
  diff <file> [--print]      Open a file next to its upstream version (--print writes the diff to stdout)
  copy <file>                Copy the upstream version over the local file
  init                       Write a starter ref-diff.config.js

Options:
  -h, --help                 Show this help
  -v, --version              Show the version

Config: ref-diff.config.js (.mjs, .cjs or .json) in the project root.`;

async function main(argv) {
	const [cmd, ...rest] = argv;
	const flags = new Set(rest.filter((a) => a.startsWith("--")));
	const file = rest.find((a) => !a.startsWith("--"));
	if (!cmd || cmd === "--help" || cmd === "-h" || cmd === "help") return console.log(HELP);
	if (cmd === "--version" || cmd === "-v") return console.log(require("../package.json").version);
	if (cmd === "init") return init(process.cwd());
	if (!["dump", "diff", "copy"].includes(cmd))
		throw new ConfigError(`unknown command "${cmd}". Run ref-diff --help.`);
	if (cmd !== "dump" && !file) throw new ConfigError(`usage: ref-diff ${cmd} <file>`);
	const ctx = await loadConfig(process.cwd());
	if (cmd === "dump")
		process.exitCode = dump(ctx, { clean: flags.has("--clean"), check: flags.has("--check") }).code;
	else if (cmd === "diff") diff(ctx, file, { print: flags.has("--print") });
	else copy(ctx, file);
}

main(process.argv.slice(2)).catch((e) => {
	console.error(
		`ref-diff: ${e instanceof ConfigError || e instanceof SyntaxError ? e.message : e.stack}`,
	);
	process.exitCode = 1;
});
