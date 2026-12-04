// URL rules that give the same result as app/heuristics.py. Each check returns
// [points, reason], [points, reason, params] or null; params holds details the UI shows in plain words.

const SUSPICIOUS_TLDS = new Set(["xyz", "top", "click", "icu", "buzz", "cfd", "sbs", "shop", "online", "site", "live", "vip"]);

const SUSPICIOUS_KEYWORDS = [
    "xacthuc", "xac-thuc", "dangnhap", "dang-nhap", "login", "verify",
    "khoa-tai-khoan", "mo-khoa", "nhanqua", "nhan-qua", "trungthuong",
    "hoantien", "hoan-tien", "update", "secure", "otp",
    "nganhang", "ngan-hang", "ebanking", "tinchap", "quatang", "qua-tang", "nhantien", "chuyentien",
];

// ".com.vn" or ".vn-" before the real suffix: scb.com.vn-ax.xyz, techcombank.vn-iy.life
const FAKE_VN_SUFFIX = /(?:^|[.-])(?:com|gov|net|org|edu)[.-]vn(?:$|[.-])|\.vn-/;

const SHORTENERS = new Set(["bit.ly", "tinyurl.com", "t.co", "goo.gl", "rb.gy", "cutt.ly", "is.gd", "shorturl.at"]);

// Python's len(): characters, not UTF-16 units
const length = (s) => Array.from(s).length;

// ipaddress.IPv4Address: four decimal parts of at most 3 digits, 0-255, no leading zero
function isIPv4(s) {
    const parts = s.split(".");
    return parts.length === 4 && parts.every((p) => /^\d{1,3}$/.test(p) && Number(p) <= 255 && (p === "0" || p[0] !== "0"));
}

// ipaddress.IPv6Address, with an optional "%scope" and an IPv4 address in the last part
function isIPv6(s) {
    const percent = s.indexOf("%");
    if (percent !== -1) {
        const scope = s.slice(percent + 1);
        if (!scope || scope.includes("%")) return false;
        s = s.slice(0, percent);
    }
    const parts = s.split(":");
    if (parts.length < 3) return false;
    if (parts.at(-1).includes(".")) {
        if (!isIPv4(parts.at(-1))) return false;
        parts.splice(-1, 1, "0", "0"); // two hextets in place of the IPv4 address
    }
    if (parts.length > 9) return false;
    // "::" may appear once, and only between the first and the last part
    const inner = parts.slice(1, -1);
    const skips = inner.filter((p) => p === "").length;
    if (skips > 1) return false;
    let groups = parts;
    if (skips === 1) {
        // hi parts before "::" and lo parts after it; a leading or trailing ":" only goes with "::"
        const skip = inner.indexOf("") + 1;
        let hi = skip, lo = parts.length - skip - 1;
        if (!parts[0]) {
            hi -= 1;
            if (hi) return false;
        }
        if (!parts.at(-1)) {
            lo -= 1;
            if (lo) return false;
        }
        // "::" must stand for at least one group of zeros
        if (8 - (hi + lo) < 1) return false;
        groups = [...parts.slice(0, hi), ...parts.slice(parts.length - lo)];
    } else if (parts.length !== 8) {
        return false;
    }
    return groups.every((p) => /^[0-9a-fA-F]{1,4}$/.test(p));
}

export function checkIpHost(u) {
    if (isIPv4(u.hostname) || isIPv6(u.hostname)) {
        return [30, "URL uses a raw IP address instead of a domain name"];
    }
    return null;
}

export function checkAtSymbol(u) {
    const scheme = u.original.indexOf("://");
    const rest = scheme === -1 ? u.original : u.original.slice(scheme + 3);
    if (rest.split("/")[0].includes("@")) {
        return [30, "URL contains '@' before the host, which can disguise the real domain"];
    }
    return null;
}

export function checkNoHttps(u) {
    if (u.scheme === "http") return [10, "Connection is not encrypted (HTTP instead of HTTPS)"];
    return null;
}

export function checkLongUrl(u) {
    const n = length(u.original);
    if (n > 100) return [10, `URL is unusually long (${n} characters)`];
    return null;
}

export function checkManySubdomains(u) {
    if ((u.subdomain.match(/\./g) ?? []).length >= 2) {
        return [15, `Excessive number of subdomains (${u.subdomain})`];
    }
    return null;
}

export function checkSuspiciousTld(u) {
    if (SUSPICIOUS_TLDS.has(u.suffix)) {
        return [15, `Top-level domain '.${u.suffix}' is frequently abused for phishing`, { suffix: u.suffix }];
    }
    return null;
}

export function checkKeywords(u) {
    const text = (u.hostname + u.path + u.query).toLowerCase();
    const found = SUSPICIOUS_KEYWORDS.filter((k) => text.includes(k));
    if (found.length > 0) {
        return [Math.min(10 * found.length, 25), "Contains suspicious keywords: " + found.join(", ")];
    }
    return null;
}

export function checkFakeVnSuffix(u) {
    // hostname[: -len(suffix) - 1]: a negative end that goes past the start gives "" in Python
    const chars = Array.from(u.hostname);
    const name = u.suffix ? chars.slice(0, Math.max(0, chars.length - length(u.suffix) - 1)).join("") : u.hostname;
    if (FAKE_VN_SUFFIX.test(name)) {
        return [25, `Hostname imitates a Vietnamese domain, but the real domain is ${u.registered_domain}`];
    }
    return null;
}

export function checkShortener(u) {
    if (SHORTENERS.has(u.registered_domain) || SHORTENERS.has(u.hostname)) {
        return [10, "URL shortener hides the final destination"];
    }
    return null;
}

export function checkPunycode(u) {
    if (u.hostname.includes("xn--")) {
        return [25, "Hostname contains punycode (xn--), which may impersonate Latin characters"];
    }
    return null;
}

// to_finding in Python: a check's result as a reason object; params only when the check gave them
export function toFinding(rule, result) {
    const finding = { rule, points: result[0], reason: result[1] };
    if (result.length > 2) finding.params = result[2];
    return finding;
}

// Same order and same rule names as ALL_CHECKS in Python: the names are the keys of the learned weights
export const ALL_CHECKS = [
    ["check_ip_host", checkIpHost], ["check_at_symbol", checkAtSymbol], ["check_no_https", checkNoHttps],
    ["check_long_url", checkLongUrl], ["check_many_subdomains", checkManySubdomains],
    ["check_suspicious_tld", checkSuspiciousTld], ["check_keywords", checkKeywords],
    ["check_shortener", checkShortener], ["check_punycode", checkPunycode], ["check_fake_vn_suffix", checkFakeVnSuffix],
];
