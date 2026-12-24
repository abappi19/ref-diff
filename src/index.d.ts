export interface Config {
	/** Path to the upstream root, relative to this file. */
	reference: string;
	/** Ordered `{ localDir: referenceDir }`. localDir is relative to the project root, referenceDir to `reference`. The first match wins. */
	map: Record<string, string>;
	/** Output folder for `dump`. Default `ref-diff`. */
	out?: string;
	/** File or folder names to skip, with `*` wildcards. Replaces the defaults. */
	skip?: string[];
	/** Command run once in a temp folder to format the reference copies, or `false` for no formatting. */
	format?: string | false;
	/** Project files copied into that temp folder before `format` runs, e.g. `[".prettierrc"]`. */
	formatConfig?: string[];
	/** Command that opens a side-by-side diff. Default `code --diff`. */
	editor?: string;
}

export function defineConfig(config: Config): Config;
