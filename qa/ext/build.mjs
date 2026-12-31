// Builds qa/.build/ext: the extension as it is in extension/dist, plus what the QA tests need to run
// the UI inside a real extension. The real manifest already declares the popup, the options page and
// the icons; only a content script for the banner is added, because the extension has none yet.
// extension/ itself is never changed. Run: node ext/build.mjs (the e2e tests run it for you).
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const at = (path) => fileURLToPath(new URL(path, import.meta.url));
const DIST = at("../../extension/dist");
const OUT = at("../.build/ext");
const require = createRequire(at("../../extension/package.json"));
const { build } = await import(require.resolve("esbuild"));

export const QA_PORT = Number(process.env.QA_PORT ?? 4173);

if (!existsSync(`${DIST}/manifest.json`)) {
    console.error("extension/dist is missing: run npm run build in extension/ first");
    process.exit(1);
}
rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
cpSync(DIST, OUT, { recursive: true });
cpSync(at("../../extension/ui"), `${OUT}/ui`, { recursive: true });
await build({ entryPoints: [at("content.js")], bundle: true, format: "iife", target: "chrome120", outfile: `${OUT}/qa-content.js`, logLevel: "warning" });

const manifest = JSON.parse(readFileSync(`${OUT}/manifest.json`, "utf8"));
manifest.content_scripts = [{ matches: [`http://localhost:${QA_PORT}/qa/pages/*`, `http://127.0.0.1:${QA_PORT}/qa/pages/*`], js: ["qa-content.js"], run_at: "document_idle" }];
writeFileSync(`${OUT}/manifest.json`, JSON.stringify(manifest, null, 4));
console.log(`QA extension built in ${OUT}`);
