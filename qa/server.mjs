// A small static server for the QA tests. It serves only extension/ and qa/ from the project folder,
// on localhost, so every test page is local: no phishing page is ever opened or downloaded.
//
// The extension pages (extension/ui/**/*.html) are served with the same Content-Security-Policy that
// Manifest V3 gives extension pages, so an inline script or a remote resource would be blocked here too.
// A page under qa/pages/ whose name starts with "tt-" is served with Trusted Types enforced, like
// some big sites (Google, parts of Facebook) do.
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize, sep } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const ALLOWED = ["extension", "qa"];
const PORT = Number(process.env.QA_PORT ?? 4173);
const MV3_CSP = "script-src 'self'; object-src 'self'";
const TYPES = {
    ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8",
    ".css": "text/css; charset=utf-8", ".json": "application/json; charset=utf-8", ".svg": "image/svg+xml",
    ".png": "image/png", ".woff2": "font/woff2", ".pdf": "application/pdf", ".txt": "text/plain; charset=utf-8",
};

createServer(async (req, res) => {
    const path = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
    const file = normalize(join(ROOT, path));
    const top = file.slice(ROOT.length).split(sep)[0];
    if (!file.startsWith(ROOT) || !ALLOWED.includes(top) || file.includes(`${sep}node_modules${sep}`)) {
        res.writeHead(404).end();
        return;
    }
    try {
        if (!(await stat(file)).isFile()) throw new Error("not a file");
        const headers = { "content-type": TYPES[extname(file)] ?? "application/octet-stream", "cache-control": "no-store" };
        if (path.startsWith("/extension/ui/") && file.endsWith(".html")) headers["content-security-policy"] = MV3_CSP;
        if (/\/qa\/pages\/tt-[^/]*\.html$/.test(path)) headers["content-security-policy"] = "require-trusted-types-for 'script'";
        res.writeHead(200, headers).end(await readFile(file));
    } catch {
        res.writeHead(404).end();
    }
}).listen(PORT, "127.0.0.1", () => console.log(`QA server on http://localhost:${PORT}`));
