// URL parsing that gives the same result as app/parser.py (urllib.parse.urlparse + tldextract).
import { encodeHostname } from "./idna.js";
import { splitDomain } from "./psl.js";

const SCHEME_CHARS = /^[A-Za-z][A-Za-z0-9+.-]*$/;

// urllib.parse.uses_params: only these schemes have ";params" split off the path
const USES_PARAMS = new Set(["", "ftp", "hdl", "prospero", "http", "imap", "https", "shttp", "rtsp", "rtsps", "rtspu",
    "sip", "sips", "mms", "sftp", "tel"]);

// Python's whitespace (str.strip(), \s in re): JavaScript's trim() and \s differ on a few characters,
// such as \x1c-\x1f (spaces only in Python) and \ufeff (only in JavaScript)
export const PY_SPACE = "\\t-\\r\\x1c-\\x20\\x85\\xa0\\u1680\\u2000-\\u200a\\u2028\\u2029\\u202f\\u205f\\u3000";
const PY_STRIP = new RegExp(`^[${PY_SPACE}]+|[${PY_SPACE}]+$`, "g");
const pyStrip = (s) => s.replace(PY_STRIP, "");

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
    const semi = USES_PARAMS.has(scheme) ? url.indexOf(";", Math.max(url.lastIndexOf("/"), 0)) : -1;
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

// tldextract reads the host it is given leniently (remote._host_from_authority): everything from
// the first ":" is taken for a port, so "::ffff:1.2.3.4" leaves an empty host
function lenientHost(hostname) {
    return pyStrip(hostname.split(":")[0]).replace(/[.\u3002\uff0e\uff61]+$/, "");
}

// suffixes: loadSuffixList(text of data/public_suffix_list.dat), built once and reused for every URL
export function parseUrl(raw, suffixes) {
    let url = pyStrip(raw);
    if (!url.includes("://")) url = `http://${url}`;
    const parts = splitUrl(url);
    // IDNA 2003, as Python: straße.de becomes strasse.de (a browser would give xn--strae-oqa.de, but
    // browsers hand the extension URLs that are already in ASCII, so only typed URLs get here)
    // parser.py lowers the hostname again, zone included: (parts.hostname or "").lower().rstrip(".")
    const hostname = encodeHostname(hostnameOf(parts.netloc).toLowerCase().replace(/\.+$/, ""));
    const ext = splitDomain(lenientHost(hostname), suffixes);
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
