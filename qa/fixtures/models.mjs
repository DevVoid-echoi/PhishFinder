// Made-up PageModels (extension/ui/model.js) for every state and edge case the QA tests cover.
// Every host is invented, an official domain, or under .example; no phishing page is opened to make them.
// This is a JavaScript module rather than JSON so that it can hold NaN and other values JSON cannot.

const reason = (rule, points, params) => ({ rule, points, reason: `${rule} (mock)`, ...(params ? { params } : {}) });

const DANGER_REASONS = [
    reason("check_lookalike", 40, { brand: "Vietcombank" }),
    reason("domain_age", 35, { days: 3 }),
    reason("page_asks_otp_card", 20),
    reason("check_keywords", 10),
    reason("check_no_https", 10),
];

// Every rule the client or the server can return, for the "10+ reasons" case
const ALL_REASONS = [
    reason("check_blacklist", 100), reason("check_lookalike", 40, { brand: "Ngân hàng TMCP Ngoại thương Việt Nam" }),
    reason("domain_age", 35, { days: 2 }), reason("page_brand_login", 30, { brand: "Vietcombank" }),
    reason("page_asks_otp_card", 25), reason("page_new_domain_sensitive", 25), reason("page_form_external", 20),
    reason("ai_impersonation_credentials", 20), reason("ai_money_transfer", 20), reason("ai_urgency", 15),
    reason("check_suspicious_tld", 15, { suffix: "click" }), reason("check_punycode", 15), reason("check_fake_vn_suffix", 15),
    reason("check_keywords", 10), reason("check_no_https", 10), reason("check_many_subdomains", 5),
];

const XSS = `<img src=x onerror="window.__xss=(window.__xss||0)+1">`;

const base = (over) => ({ status: "ready", trusted: false, serverChecked: true, ...over });

export const MODELS = {
    // The states the screens are designed for
    safe: base({ host: "vietcombank.com.vn", level: "likely_safe", score: 0, reasons: [] }),
    suspicious: base({
        host: "nhanqua-tet2027.click", level: "suspicious", score: 45,
        reasons: [reason("domain_age", 15, { days: 41 }), reason("check_suspicious_tld", 15, { suffix: "click" }),
            reason("check_keywords", 10), reason("check_no_https", 10)],
    }),
    danger: base({ host: "vietcombank-xacthuc.example", level: "dangerous", score: 100, reasons: DANGER_REASONS }),
    scanning: { status: "scanning", host: "shop-giamgia.example" },
    offline: base({ status: "offline", host: "tintuc-moi.example", level: "likely_safe", score: 10, serverChecked: false,
        reasons: [reason("check_no_https", 10)] }),
    offline_danger: base({ status: "offline", host: "sh0pee-sale.example", level: "dangerous", score: 65, serverChecked: false,
        reasons: [reason("check_lookalike", 40, { brand: "Shopee" }), reason("check_keywords", 25)] }),
    trusted: base({ host: "noibo.congty.example", level: "suspicious", score: 30, trusted: true, reasons: [reason("domain_age", 15, { days: 90 })] }),
    unsupported: { status: "unsupported" },
    error: { status: "error", host: "trang-loi.example" },

    // Hostnames that are long, deep, international or deceptive
    long_host: base({ level: "dangerous", score: 80, reasons: DANGER_REASONS.slice(0, 2),
        host: "dang-nhap-xac-thuc-tai-khoan-ngan-hang-vietcombank-nhan-qua-tri-an-2027.secure-login-verify-account-update-now.example" }),
    many_subdomains: base({ level: "dangerous", score: 70, reasons: [reason("check_many_subdomains", 5), reason("check_lookalike", 40, { brand: "Vietcombank" })],
        host: "vietcombank.com.vn.login.secure.verify.account.update.x7k2.example" }),
    idn_punycode: base({ level: "dangerous", score: 75, reasons: [reason("check_punycode", 15), reason("check_lookalike", 40, { brand: "Vietcombank" })],
        host: "xn--vietcombnk-6qi.com" }),
    homograph_unicode: base({ level: "dangerous", score: 75, reasons: [reason("check_punycode", 15), reason("check_lookalike", 40, { brand: "Vietcombank" })],
        host: "vietcombаnk.com" }), // the second "a" is Cyrillic U+0430
    idn_vietnamese: base({ level: "likely_safe", score: 0, reasons: [], host: "bánhmì.vn" }),

    // Number of reasons
    reasons_0_danger: base({ host: "blacklisted.example", level: "dangerous", score: 100, reasons: [] }),
    reasons_1: base({ host: "mot-ly-do.example", level: "suspicious", score: 30, reasons: [reason("check_suspicious_tld", 30, { suffix: "top" })] }),
    reasons_16: base({ host: "nhieu-ly-do.example", level: "dangerous", score: 100, reasons: ALL_REASONS }),

    // Scores at the edges and at the thresholds (suspicious from 30, dangerous from 60)
    score_0: base({ host: "diem-0.example", level: "likely_safe", score: 0, reasons: [] }),
    score_29: base({ host: "diem-29.example", level: "likely_safe", score: 29, reasons: [reason("check_keywords", 29)] }),
    score_30: base({ host: "diem-30.example", level: "suspicious", score: 30, reasons: [reason("check_keywords", 30)] }),
    score_59: base({ host: "diem-59.example", level: "suspicious", score: 59, reasons: [reason("check_keywords", 59)] }),
    score_60: base({ host: "diem-60.example", level: "dangerous", score: 60, reasons: [reason("check_keywords", 60)] }),
    score_100: base({ host: "diem-100.example", level: "dangerous", score: 100, reasons: DANGER_REASONS }),
    score_null: base({ host: "diem-null.example", level: "dangerous", score: null, reasons: DANGER_REASONS.slice(0, 1) }),
    score_nan: base({ host: "diem-nan.example", level: "dangerous", score: NaN, reasons: DANGER_REASONS.slice(0, 1) }),
    score_negative: base({ host: "diem-am.example", level: "likely_safe", score: -5, reasons: [] }),
    score_over: base({ host: "diem-150.example", level: "dangerous", score: 150, reasons: DANGER_REASONS }),
    score_string: base({ host: "diem-chuoi.example", level: "suspicious", score: "45", reasons: [reason("check_keywords", 45)] }),

    // Levels and statuses the UI was not designed for: they must not look safe
    level_missing: base({ host: "khong-co-level.example", score: 80, reasons: DANGER_REASONS.slice(0, 2) }),
    level_unknown: base({ host: "level-la.example", level: "phishing", score: 90, reasons: DANGER_REASONS.slice(0, 2) }),
    status_unknown: { status: "weird", host: "status-la.example", level: "dangerous", score: 90, reasons: DANGER_REASONS },
    empty_object: {},

    // Text a scammer controls: the host, the brand and other params, the rule name and its wording
    xss_host: base({ level: "dangerous", score: 90, host: `${XSS}.example`, reasons: DANGER_REASONS.slice(0, 1) }),
    xss_params: base({ host: "xss-params.example", level: "dangerous", score: 90, reasons: [
        reason("check_lookalike", 40, { brand: XSS }),
        reason("domain_age", 35, { days: `<svg onload="window.__xss=(window.__xss||0)+1">` }),
        reason("check_suspicious_tld", 15, { suffix: `"><img src=x onerror="window.__xss=(window.__xss||0)+1">` }),
        { rule: `<img src=x onerror="window.__xss=(window.__xss||0)+1">`, points: 10, reason: XSS },
        reason("page_brand_login", 30, { brand: "{days}{brand}{suffix}" }),
    ] }),
};

export const XSS_MARKER = "__xss";
