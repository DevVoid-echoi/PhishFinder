// Made-up results for the dev previews. The hosts are invented or official; no phishing page is ever
// opened or downloaded to make these. Reasons have the shape analyze() returns, plus optional params.
export const MOCKS = {
    safe: {
        status: "ready", host: "vietcombank.com.vn", level: "likely_safe", score: 0,
        reasons: [], trusted: false, serverChecked: true,
    },
    suspicious: {
        status: "ready", host: "nhanqua-tet2027.click", level: "suspicious", score: 45, serverChecked: true, trusted: false,
        reasons: [
            { rule: "domain_age", points: 15, reason: "Domain is fairly new (41 days old)", params: { days: 41 } },
            { rule: "check_suspicious_tld", points: 15, reason: "Top-level domain '.click' is frequently abused for phishing", params: { suffix: "click" } },
            { rule: "check_keywords", points: 10, reason: "Contains suspicious keywords: nhanqua" },
            { rule: "check_no_https", points: 10, reason: "Connection is not encrypted (HTTP instead of HTTPS)" },
        ],
    },
    danger: {
        status: "ready", host: "vietcombank-xacthuc.example", level: "dangerous", score: 100, serverChecked: true, trusted: false,
        reasons: [
            { rule: "check_lookalike", points: 40, reason: "Domain contains 'vietcombank' but is not an official vietcombank domain", params: { brand: "Vietcombank" } },
            { rule: "domain_age", points: 35, reason: "Domain was registered 3 days ago", params: { days: 3 } },
            { rule: "page_asks_otp_card", points: 20, reason: "The page asks for an OTP or a card number" },
            { rule: "check_keywords", points: 10, reason: "Contains suspicious keywords: xacthuc" },
            { rule: "check_no_https", points: 10, reason: "Connection is not encrypted (HTTP instead of HTTPS)" },
        ],
    },
    scanning: { status: "scanning", host: "shop-giamgia.example" },
    offline: {
        status: "offline", host: "tintuc-moi.example", level: "likely_safe", score: 10, serverChecked: false, trusted: false,
        reasons: [{ rule: "check_no_https", points: 10, reason: "Connection is not encrypted (HTTP instead of HTTPS)" }],
    },
    offline_danger: {
        status: "offline", host: "sh0pee-sale.example", level: "dangerous", score: 65, serverChecked: false, trusted: false,
        reasons: [
            { rule: "check_lookalike", points: 40, reason: "Domain 'sh0pee-sale' closely resembles 'shopee' (possible impersonation)", params: { brand: "Shopee" } },
            { rule: "check_keywords", points: 25, reason: "Contains suspicious keywords: sale" },
        ],
    },
    trusted: {
        status: "ready", host: "noibo.congty.example", level: "suspicious", score: 30, serverChecked: true, trusted: true,
        reasons: [{ rule: "domain_age", points: 15, reason: "Domain is fairly new (90 days old)", params: { days: 90 } }],
    },
    unsupported: { status: "unsupported" },
    error: { status: "error", host: "trang-loi.example" },
};
