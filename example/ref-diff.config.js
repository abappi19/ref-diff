const { defineConfig } = require("ref-diff");

module.exports = defineConfig({
	// In a real project this is a git submodule pinned to the upstream commit.
	reference: "web",
	// mobile/src/shared is a copy of web/src/shared.
	map: { "mobile/src/shared": "src/shared" },
	// The web app has its own style, so format its files like the mobile app before diffing.
	format: "oxfmt",
	formatConfig: [".oxfmtrc.json"],
});
