// The UI texts and the mapping from results to screens: both languages complete, every rule the
// Python core or the server can return has plain words, and the duck's mood follows the verdict.
import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { BANNER_TOKENS } from "../ui/banner/banner-styles.js";
import { _strings, setLocale, t } from "../ui/i18n.js";
import { asciiHost, hasVerdict, moodFor, reasonText, statusKey } from "../ui/model.js";
import { cleanHost } from "../ui/options/options.js";
import { data } from "./context.js";

// Rules that only the server returns (domain age, TLS, page analysis, AI)
const SERVER_RULES = ["domain_age", "tls", "page_brand_login", "page_asks_otp_card", "page_new_domain_sensitive",
    "page_form_external", "ai_impersonation_credentials", "ai_money_transfer", "ai_urgency"];

test("English has every Vietnamese key, and nothing else", () => {
    const vi = Object.keys(_strings.vi).filter((k) => k !== "app.name");
    const missing = vi.filter((k) => !(k in _strings.en));
    const extra = Object.keys(_strings.en).filter((k) => !(k in _strings.vi));
    assert.deepEqual([missing, extra], [[], []]);
});

test("every rule in the vectors and from the server has its own text", () => {
    const rules = new Set([...data.vectors.flatMap((v) => v.reasons.map(([rule]) => rule)), ...SERVER_RULES]);
    for (const rule of rules) assert.notEqual(reasonText({ rule, points: 10 }), t("reason.unknown"), rule);
});

test("params make the reason specific, and are optional", () => {
    setLocale("vi");
    assert.equal(reasonText({ rule: "check_lookalike", points: 40, params: { brand: "Vietcombank" } }), "Giả mạo tên Vietcombank");
    assert.equal(reasonText({ rule: "domain_age", points: 35, params: { days: 3 } }), "Tên miền mới tạo 3 ngày trước");
    assert.equal(reasonText({ rule: "domain_age", points: 35 }), "Tên miền mới được tạo gần đây");
});

test("a dangerous page never shows a sleeping duck, even offline", () => {
    assert.equal(moodFor({ status: "offline", level: "dangerous" }), "danger");
    assert.equal(moodFor({ status: "offline", level: "likely_safe" }), "offline");
    assert.equal(moodFor({ status: "scanning" }), "scanning");
    assert.equal(moodFor({ status: "ready", level: "suspicious", trusted: true }), "safe");
    assert.equal(statusKey({ status: "ready", level: "dangerous" }), "danger");
});

test("only a clear likely_safe verdict shows the safe duck", () => {
    for (const model of [{}, { status: "ready" }, { status: "ready", level: "phishing", score: 90 }, { status: "weird", level: "likely_safe" },
        { url: "http://", error: "x" }]) {
        assert.equal(statusKey(model), "error", JSON.stringify(model));
        assert.equal(moodFor(model), "offline", JSON.stringify(model));
        assert.equal(hasVerdict(model), false, JSON.stringify(model));
    }
    assert.equal(statusKey({ status: "ready", level: "likely_safe" }), "safe");
    assert.equal(statusKey({ status: "offline", level: "likely_safe" }), "offline");
    assert.equal(hasVerdict({ status: "offline", level: "dangerous" }), true);
    assert.equal(statusKey({ status: "weird", level: "dangerous" }), "danger");
});

test("the danger message starts plain and serious", () => {
    setLocale("vi");
    assert.equal(t("status.danger.title"), "Trang này có dấu hiệu lừa đảo.");
    assert.match(t("warning.lead"), /^Đừng nhập mật khẩu/);
});

test("a safe page still reminds the user not to type an OTP from a message link", () => {
    setLocale("vi");
    assert.match(t("status.safe.reminder"), /OTP/);
});

test("trusted sites accept a hostname or a pasted link, nothing else", () => {
    assert.equal(cleanHost("  https://Shop.Example.com/login?a=1 "), "shop.example.com");
    assert.equal(cleanHost("congty.vn."), "congty.vn");
    assert.equal(cleanHost("bánhmì.vn"), "xn--bnhm-5na3e.vn");
    for (const bad of ["", "localhost", "a b.com", "1.2.3.4", "javascript:alert(1)", "ví dụ.vn"]) assert.equal(cleanHost(bad), null, bad);
});

test("a host with look-alike letters is shown in its xn-- form", () => {
    assert.equal(asciiHost("vietcomb\u0430nk.com"), "xn--vietcombnk-6qi.com");
    assert.equal(asciiHost("xn--vietcombnk-6qi.com"), "xn--vietcombnk-6qi.com");
    assert.equal(asciiHost("shop.example.com"), "shop.example.com");
    assert.equal(asciiHost(undefined), undefined);
});

test("the banner's copy of the colours matches tokens.css in both themes", () => {
    const css = readFileSync(new URL("../ui/tokens.css", import.meta.url), "utf-8");
    const block = (selector) => {
        const start = css.indexOf(`${selector} {`);
        return css.slice(start, css.indexOf("}", start));
    };
    const value = (text, name) => text.match(new RegExp(`--pf-${name}:\\s*(#[0-9A-Fa-f]{6})`))?.[1];
    const blocks = { light: block(':root,\n[data-theme="light"]'), dark: block('[data-theme="dark"]') };
    for (const [theme, tokens] of Object.entries(BANNER_TOKENS)) {
        for (const [name, hex] of Object.entries(tokens)) {
            // A dark value not set in the dark block is the light one
            const expected = value(blocks[theme], name) ?? value(blocks.light, name);
            assert.equal(hex, expected, `${theme} --pf-${name}`);
        }
    }
});
