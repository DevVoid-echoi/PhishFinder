// Public Suffix List matching that gives the same result as tldextract (app/parser.py),
// read from the same file: data/public_suffix_list.dat.
import { toUnicode } from "punycode/punycode.es6.js";

// tldextract's PUBLIC_SUFFIX_RE: a rule starts with optional ".*!" and a letter or digit
const RULE = /^[.*!]*[\p{L}\p{N}_]\S*/u;
const PRIVATE_START = "// ===BEGIN PRIVATE DOMAINS===";

// Rules are stored label by label from the right: "com.vn" becomes vn -> com
function addRule(root, rule, isPrivate) {
    let node = root;
    for (const label of rule.split(".").reverse()) {
        node.matches[label] ??= { matches: {}, end: false, isPrivate: false };
        node = node.matches[label];
    }
    node.end = true;
    node.isPrivate = isPrivate;
}

export function loadSuffixList(text) {
    const root = { matches: {}, end: false, isPrivate: false };
    const cut = text.indexOf(PRIVATE_START);
    const parts = [[text.slice(0, cut === -1 ? text.length : cut), false], [cut === -1 ? "" : text.slice(cut), true]];
    for (const [part, isPrivate] of parts) {
        for (const line of part.split("\n")) {
            const m = RULE.exec(line);
            if (m) addRule(root, m[0], isPrivate);
        }
    }
    return root;
}

// tldextract's _decode_punycode: rules are written in Unicode, hostnames arrive in punycode
function decodeLabel(label) {
    const lowered = label.toLowerCase();
    if (lowered.startsWith("xn--")) {
        try {
            return toUnicode(lowered);
        } catch {
            return lowered;
        }
    }
    return lowered;
}

// Index of the first label of the public suffix, or null when no rule matches (tldextract's suffix_index).
// Object.hasOwn, not "in": a label named "constructor" must not match a property every object has
function suffixIndex(labels, root) {
    let node = root;
    let suffixIdx = labels.length;
    let labelIdx = labels.length;
    for (let i = labels.length - 1; i >= 0; i--) {
        const decoded = decodeLabel(labels[i]);
        if (Object.hasOwn(node.matches, decoded)) {
            labelIdx -= 1;
            node = node.matches[decoded];
            if (node.end) suffixIdx = labelIdx;
            continue;
        }
        // "*.ck" makes any label before "ck" part of the suffix, except the "!www.ck" exceptions
        if (Object.hasOwn(node.matches, "*")) {
            return Object.hasOwn(node.matches, "!" + decoded) ? labelIdx : labelIdx - 1;
        }
        break;
    }
    return suffixIdx === labels.length ? null : suffixIdx;
}

const IPV4 = /^(?:(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)\.){3}(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)$/;

// tldextract's subdomain, domain and suffix of a hostname. With no matching rule the last label
// is the domain and the suffix is empty (tldts would apply a default "*" rule instead)
export function splitDomain(hostname, root) {
    // Ideographic and full-width dots separate labels too
    hostname = hostname.replace(/[\u3002\uff0e\uff61]/g, ".");
    const labels = hostname.split(".");
    const idx = suffixIndex(labels, root);
    if (idx === null) {
        if (labels.length === 4 && IPV4.test(hostname)) return { subdomain: "", domain: hostname, suffix: "" };
        return { subdomain: labels.slice(0, -1).join("."), domain: labels.at(-1), suffix: "" };
    }
    return {
        subdomain: idx >= 2 ? labels.slice(0, idx - 1).join(".") : "",
        domain: idx > 0 ? labels[idx - 1] : "",
        suffix: labels.slice(idx).join("."),
    };
}
