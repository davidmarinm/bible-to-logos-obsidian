import { build } from "esbuild";
await build({
  entryPoints: ["src/main.ts"],
  bundle: true,
  format: "cjs",
  target: "es2022",
  external: [
    "obsidian",
    "@codemirror/state",
    "@codemirror/view",
    "@codemirror/commands",
    "@lezer/common",
  ],
  outfile: "main.js",
  minify: true,
  banner: {
    js: "/* Bible to Logos 0.1.1 — David con Codex (OpenAI). MIT. See source and THIRD-PARTY-NOTICES.md. */",
  },
  logLevel: "info",
});
