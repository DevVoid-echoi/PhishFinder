// Brand impersonation checks that give the same result as app/lookalike.py, read from the same
// data/brands.json.
import { toUnicodeLabel } from "./idna.js";
import { PY_SPACE } from "./parse.js";
import { similarity } from "./similarity.js";

const HOMOGLYPHS = [["rn", "m"], ["vv", "w"], ["0", "o"], ["1", "l"], ["3", "e"], ["5", "s"]];

// Cyrillic and Greek letters that look like Latin ones
const CONFUSABLES = {
    "а": "a", "е": "e", "о": "o", "р": "p", "с": "c", "х": "x", "у": "y", "і": "i", "ј": "j",
    "ѕ": "s", "ԁ": "d", "һ": "h", "ӏ": "l", "ο": "o", "ν": "v", "α": "a", "ı": "i",
};

// re.split(r"[.\s]") with Python's whitespace
const TOKEN_SEPARATOR = new RegExp(`[.${PY_SPACE}]`);

const SHORT_BRAND_LEN = 5;
const MIN_BRAND_LEN = 3; // acb, vib, shb: matched as whole tokens only (SHORT_BRAND_LEN)

// text: the content of data/brands.json. Brands keep the file's order, as in Python, so both
// report the same brand when a domain matches several
export function loadBrands(text) {
    const brands = {};
    for (const [name, info] of Object.entries(JSON.parse(text))) {
        brands[name] = {
            official: new Set(info.official),
            aliases: new Set(info.aliases ?? []),
            officialSuffixes: new Set(info.official_suffixes ?? []),
        };
    }
    return brands;
}

function unpunycode(label) {
    if (label.startsWith("xn--")) {
        // Python's label.encode("ascii") fails first: the label is returned as it is
        if (/[^\x00-\x7f]/.test(label)) return label;
        try {
            label = toUnicodeLabel(label);
        } catch {
            return label;
        }
    }
    return Array.from(label, (ch) => CONFUSABLES[ch] ?? ch).join("");
}

function normalize(s) {
    s = s.toLowerCase().split(".").map(unpunycode).join(".");
    s = s.replaceAll("-", "");
    for (const [fake, real] of HOMOGLYPHS) s = s.replaceAll(fake, real);
    return s;
}

function tokens(text) {
    const labels = text.toLowerCase().split(TOKEN_SEPARATOR).map(unpunycode);
    const result = new Set();
    for (const label of labels) {
        for (const t of label.split("-")) {
            if (t) result.add(normalize(t));
        }
    }
    return result;
}

function containsBrand(brand, text) {
    if (brand.length <= SHORT_BRAND_LEN) return tokens(text).has(brand);
    return normalize(text).includes(brand);
}

// owned_by in Python: an official domain of this brand, or one under a suffix the brand's own owner
// registers (dichvucong.<province>.gov.vn). Only the brand checks skip these, never page analysis
function ownedBy(info, registeredDomain) {
    return info.official.has(registeredDomain) || [...info.officialSuffixes].some((s) => registeredDomain.endsWith(`.${s}`));
}

function isOfficial(registeredDomain, brands) {
    return Object.values(brands).some((info) => info.official.has(registeredDomain));
}

// [points, reason, { brand }] or null. checkDomain=false (allowlisted popular domain): skip the checks on the
// registered domain itself, but keep the subdomain checks, because anyone can create
// vietcombank-xacthuc.<platform> on a popular hosting platform.
export function checkLookalike(u, brands, checkDomain = true) {
    if (isOfficial(u.registered_domain, brands)) return null;

    if (checkDomain) {
        const name = normalize(u.domain_name);
        for (const brand of Object.keys(brands)) {
            if (ownedBy(brands[brand], u.registered_domain)) continue;
            if (brand.length >= MIN_BRAND_LEN && containsBrand(brand, u.domain_name)) {
                return [40, `Domain contains '${brand}' but is not an official ${brand} domain`, { brand }];
            }
            // Short names are too close to ordinary words (shub ~ shb), so they need an exact token
            if (brand.length > SHORT_BRAND_LEN && similarity(name, brand) >= 0.85) {
                return [40, `Domain '${u.domain_name}' closely resembles '${brand}' (possible impersonation)`, { brand }];
            }
        }
    }

    const parts = tokens(u.subdomain);
    if (checkDomain) for (const t of tokens(u.domain_name)) parts.add(t);
    for (const [brand, info] of Object.entries(brands)) {
        if (ownedBy(info, u.registered_domain)) continue;
        // sorted(hit)[0] in Python: aliases are ASCII, so both sorts agree
        const hit = [...info.aliases].filter((a) => parts.has(a)).sort();
        if (hit.length > 0) {
            return [35, `Domain uses '${hit[0]}', an abbreviation of ${brand}, but is not an official ${brand} domain`, { brand }];
        }
    }

    for (const brand of Object.keys(brands)) {
        if (ownedBy(brands[brand], u.registered_domain)) continue;
        if (brand.length >= MIN_BRAND_LEN && containsBrand(brand, u.subdomain)) {
            return [35, `'${brand}' appears in the subdomain, but the registered domain is ${u.registered_domain}`, { brand }];
        }
    }
    return null;
}
