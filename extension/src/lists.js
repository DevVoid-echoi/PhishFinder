// Blocklist, allowlist and verified domains, checked as app/lists.py does. The lists themselves
// come from the caller, so the tests and the extension can pass their own.
import { parseUrl } from "./parse.js";

// data: { allowlist, blacklist, blacklist_urls, verified }, arrays of strings (blacklist_urls in urlKey form)
export function loadLists(data = {}) {
    return {
        allowlist: new Set(data.allowlist ?? []),
        blacklist: new Set(data.blacklist ?? []),
        blacklistUrls: new Set(data.blacklist_urls ?? []),
        verified: new Set(data.verified ?? []),
    };
}

// Comparable form of a URL: scheme, case of the host and trailing slash are ignored
export function urlKey(raw, suffixes, withQuery = true) {
    const u = parseUrl(raw, suffixes);
    let key = u.hostname + u.path.replace(/\/+$/, "");
    if (withQuery && u.query) key += "?" + u.query;
    return key;
}

export function checkBlacklist(u, lists, suffixes) {
    // Match the reported URL exactly, or ignoring a query string the attacker appended
    if (lists.blacklistUrls.has(urlKey(u.original, suffixes)) || lists.blacklistUrls.has(urlKey(u.original, suffixes, false))) {
        return [100, "URL is on a list of reported phishing pages (OpenPhish)"];
    }
    for (const d of [u.hostname, u.registered_domain]) {
        if (lists.blacklist.has(d)) return [100, `Domain ${d} is on a phishing blocklist`];
    }
    return null;
}

export const isAllowlisted = (registeredDomain, lists) => lists.allowlist.has(registeredDomain);

export const isVerified = (registeredDomain, lists) => lists.verified.has(registeredDomain);
