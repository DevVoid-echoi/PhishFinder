// Turns the rules' result for one page into the PageModel the screens show (see ui/model.js).
import { checkIpHost } from "./heuristics.js";
import { isAllowlisted } from "./lists.js";
import { parseUrl } from "./parse.js";
import { splitDomain } from "./psl.js";
import { analyze } from "./scorer.js";

// The hostnames the server accepts: letters, digits and hyphens, with a dot (normalize_host in Python)
const HOST_RE = /^(?=.{1,253}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9-]{2,63}$/;

// The server is asked about every hostname outside the Tranco top 10,000, never about an IP address
export function needsServer(url, ctx) {
    const u = parseUrl(url, ctx.suffixes);
    return HOST_RE.test(u.hostname) && !checkIpHost(u) && !isAllowlisted(u.registered_domain, ctx.lists);
}

// trusted: the hostnames the user listed in the settings; a subdomain of one is trusted too. An entry
// that is a public suffix (com.vn, github.io) is ignored: it would trust every site under it
export function isTrusted(host, trusted = [], suffixes) {
    return trusted.some((t) => (host === t || host.endsWith(`.${t}`)) && splitDomain(t, suffixes).domain !== "");
}

/**
 * server: the /v1/reputation answer ({ reasons }) or null; status: "ready", "scanning" or "offline".
 * The server's reasons (domain age, TLS) are added to the local rules, as Python's analyze() does.
 */
export function pageModel(url, ctx, { server = null, status = "ready", trusted = [] } = {}) {
    const result = analyze(url, ctx, { extraReasons: server?.reasons ?? [] });
    const host = parseUrl(url, ctx.suffixes).hostname;
    return {
        status,
        host,
        level: result.level,
        score: result.score,
        reasons: result.reasons,
        trusted: isTrusted(host, trusted, ctx.suffixes),
        serverChecked: server !== null,
    };
}
