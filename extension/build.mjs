// Build the unpacked extension in dist/: bundle the scripts and copy the static files and the data.
// Then load dist/ in chrome://extensions (Developer mode, "Load unpacked").
import { build } from "esbuild";
import { cpSync, existsSync, rmSync } from "node:fs";
import { fileURLToPath } from "node:url";

const here = (path) => fileURLToPath(new URL(path, import.meta.url));

// Data files the scripts read at run time: [copied from, served at]
const DATA = [
    ["../data/public_suffix_list.dat", "data/public_suffix_list.dat"],
    ["../data/brands.json", "data/brands.json"],
    ["../data/weights.json", "data/weights.json"],
    ["data/lists.json", "data/lists.json"],
];

if (!existsSync(here("data/lists.json"))) {
    console.error("data/lists.json is missing: run python -m scripts.export_lists from the project folder first");
    process.exit(1);
}

rmSync(here("dist"), { recursive: true, force: true });
await build({
    entryPoints: [here("src/background.js")],
    bundle: true,
    format: "esm",
    target: "chrome120",
    outdir: here("dist"),
    logLevel: "info",
});
cpSync(here("static"), here("dist"), { recursive: true });
// The screens run as they are: extension pages load their ES modules directly
cpSync(here("ui"), here("dist/ui"), { recursive: true });
for (const [from, to] of DATA) cpSync(here(from), here(`dist/${to}`));
