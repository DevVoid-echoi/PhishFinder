// URL parsing that gives the same result as app/parser.py (urllib.parse.urlparse + tldextract).
import { splitDomain } from "./psl.js";

const SCHEME_CHARS = /^[A-Za-z][A-Za-z0-9+.-]*$/;

// urllib.parse.urlparse, the parts parser.py uses: scheme, netloc, path (without ;params), query
function splitUrl(url) {
    url = url.replace(/[\t\r\n]/g, "");
    let scheme = "";
    const colon = url.indexOf(":");
    if (colon > 0 && SCHEME_CHARS.test(url.slice(0, colon))) {
        scheme = url.slice(0, colon).toLowerCase();
        url = url.slice(colon + 1);
    }
    let netloc = "";
    if (url.startsWith("//")) {
        const rest = url.slice(2);
        const end = rest.search(/[/?#]/);
        netloc = end === -1 ? rest : rest.slice(0, end);
        url = end === -1 ? "" : rest.slice(end);
    }
    const hash = url.indexOf("#");
    if (hash !== -1) url = url.slice(0, hash);
    let query = "";
    const q = url.indexOf("?");
    if (q !== -1) {
        query = url.slice(q + 1);
        url = url.slice(0, q);
    }
    // urlparse moves ";params" of the last path segment out of the path
    const semi = url.indexOf(";", Math.max(url.lastIndexOf("/"), 0));
    const path = semi === -1 ? url : url.slice(0, semi);
    return { scheme, netloc, path, query };
}

// SplitResult.hostname: the host part of netloc, lower case
function hostnameOf(netloc) {
    // The last "@" ends the user name, as in Python
    const hostinfo = netloc.slice(netloc.lastIndexOf("@") + 1);
    let host;
    const open = hostinfo.indexOf("[");
    if (open !== -1) {
        const bracketed = hostinfo.slice(open + 1);
        host = bracketed.split("]")[0];
    } else {
        host = hostinfo.split(":")[0];
    }
    const percent = host.indexOf("%");
    return percent === -1 ? host.toLowerCase() : host.slice(0, percent).toLowerCase() + host.slice(percent);
}

// hostname.encode("idna"): only names with non-ASCII characters change, as a browser converts them
function toAscii(hostname) {
    if (!/[^\x00-\x7f]/.test(hostname)) return hostname;
    try {
        return new URL(`http://${hostname}/`).hostname;
    } catch {
        return hostname;
    }
}

// suffixes: loadSuffixList(text of data/public_suffix_list.dat), built once and reused for every URL
export function parseUrl(raw, suffixes) {
    let url = raw.trim();
    if (!url.includes("://")) url = `http://${url}`;
    const parts = splitUrl(url);
    const hostname = toAscii(hostnameOf(parts.netloc).replace(/\.+$/, ""));
    const ext = splitDomain(hostname, suffixes);
    return {
        original: raw,
        scheme: parts.scheme,
        hostname,
        path: parts.path,
        query: parts.query,
        registered_domain: ext.domain && ext.suffix ? `${ext.domain}.${ext.suffix}` : hostname,
        domain_name: ext.domain || hostname,
        suffix: ext.suffix,
        subdomain: ext.subdomain,
    };
}
