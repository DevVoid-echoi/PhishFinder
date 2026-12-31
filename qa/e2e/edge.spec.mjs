// Edge cases: long and deceptive hostnames, 0 to 16 reasons, scores at the edges, and data the UI
// was not designed for. Every screen must stay readable and must never look safer than the data.
import { expect, test } from "@playwright/test";
import { openPopup, openWarning, shot, text } from "./helpers.mjs";

const popupFits = (page) => page.evaluate(() => {
    const app = document.getElementById("app");
    return document.documentElement.scrollWidth <= 360 && [...app.querySelectorAll("*")].every((el) => el.getBoundingClientRect().right <= 361);
});

for (const name of ["long_host", "many_subdomains", "idn_punycode", "homograph_unicode", "idn_vietnamese"]) {
    test(`hostname ${name}: shown in full, nothing overflows`, async ({ page }) => {
        await openPopup(page, { fixture: name });
        const host = page.locator(".pf-hero__host");
        await expect(host).toBeVisible();
        expect(await popupFits(page)).toBe(true);
        await shot(page.locator("#app"), `edge-popup-${name}`);
    });
}

test("QA-04: a homograph host (Cyrillic 'а') is shown with its xn-- form or a warning, not only as 'vietcombank'", async ({ page }) => {
    await openPopup(page, { fixture: "homograph_unicode" });
    await expect(page.locator(".pf-hero")).toContainText("xn--vietcombnk-6qi.com", { timeout: 1000 });
});

test("warning page with a long, deep hostname", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await openWarning(page, { fixture: "many_subdomains" });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await shot(page, "edge-warning-many-subdomains-mobile");
});

test("1 reason: no 'more' line", async ({ page }) => {
    await openPopup(page, { fixture: "reasons_1" });
    await expect(page.locator(".pf-reasons__item")).toHaveCount(1);
    await expect(page.locator(".pf-reasons__more")).toHaveCount(0);
});

test("16 reasons: 3 shown, the rest counted, all after 'Xem chi tiết'", async ({ page }) => {
    await openPopup(page, { fixture: "reasons_16" });
    await expect(page.locator(".pf-reasons__item")).toHaveCount(3);
    await expect(page.locator(".pf-reasons__more")).toHaveText("và 13 dấu hiệu khác");
    await page.getByRole("button", { name: "Xem chi tiết" }).click();
    await expect(page.locator(".pf-reasons__item")).toHaveCount(16);
    expect(await popupFits(page)).toBe(true);
    await shot(page.locator("#app"), "edge-popup-16-reasons-expanded");
    // Every reason has its own Vietnamese text, none falls back to "Có dấu hiệu bất thường"
    await expect(page.locator(".pf-reasons__item", { hasText: text("reason.unknown") })).toHaveCount(0);
});

test("QA-20: a dangerous page with no reasons does not say 'Không có dấu hiệu đáng ngờ nào'", async ({ page }) => {
    await openPopup(page, { fixture: "reasons_0_danger" });
    await shot(page.locator("#app"), "edge-popup-danger-no-reasons");
    await expect(page.getByText(text("reasons.none"))).toHaveCount(0, { timeout: 1000 });
});

for (const [name, shown] of [["score_0", "0/100"], ["score_29", "29/100"], ["score_30", "30/100"], ["score_59", "59/100"],
    ["score_60", "60/100"], ["score_100", "100/100"], ["score_negative", "0/100"], ["score_over", "100/100"], ["score_string", "45/100"]]) {
    test(`score ${name} shows ${shown} and a bar of the same width`, async ({ page }) => {
        await openPopup(page, { fixture: name });
        await expect(page.locator(".pf-meter__value")).toHaveText(shown);
        const now = await page.locator("[role=meter]").getAttribute("aria-valuenow");
        expect(`${now}/100`).toBe(shown);
    });
}

test("QA-08: a NaN score does not print 'NaN/100'", async ({ page }) => {
    await openPopup(page, { fixture: "score_nan" });
    await shot(page.locator("#app"), "edge-popup-score-nan");
    await expect(page.locator(".pf-meter__value")).not.toContainText("NaN", { timeout: 1000 });
});

test("QA-08: a dangerous page with no score does not show a 0/100 meter", async ({ page }) => {
    await openPopup(page, { fixture: "score_null" });
    await expect(page.locator(".pf-meter__value")).not.toHaveText("0/100", { timeout: 1000 });
});

for (const name of ["level_missing", "level_unknown", "empty_object"]) {
    test(`QA-02: ${name} is not shown as a safe page`, async ({ page }) => {
        await openPopup(page, { fixture: name });
        await shot(page.locator("#app"), `edge-popup-${name}`);
        await expect(page.locator(".pf-hero svg.pf-duck--safe")).toHaveCount(0, { timeout: 1000 });
        await expect(page.locator(".pf-hero__title")).not.toHaveText(text("status.safe.title"), { timeout: 1000 });
    });
}

test("QA-02: an unknown level never prints a raw i18n key such as 'level.phishing'", async ({ page }) => {
    await openPopup(page, { fixture: "level_unknown" });
    // The badge is left out for an unknown level; nothing on the popup may show the raw key
    await expect(page.locator("#app")).not.toContainText("level.", { timeout: 1000 });
});

test("an unknown status with a dangerous level still shows the danger duck", async ({ page }) => {
    await openPopup(page, { fixture: "status_unknown" });
    await expect(page.locator(".pf-hero svg.pf-duck--danger")).toBeVisible();
});

test("long Vietnamese text (brand with diacritics) wraps inside the popup", async ({ page }) => {
    await openPopup(page, { fixture: "reasons_16" });
    await page.getByRole("button", { name: "Xem chi tiết" }).click();
    await expect(page.getByText("Giả mạo tên Ngân hàng TMCP Ngoại thương Việt Nam")).toBeVisible();
    expect(await popupFits(page)).toBe(true);
});

test("every screen in English keeps the same layout", async ({ page }) => {
    await openPopup(page, { fixture: "suspicious" }, { lang: "en" });
    await page.getByRole("button", { name: "See details" }).click();
    expect(await popupFits(page)).toBe(true);
    await shot(page.locator("#app"), "edge-popup-suspicious-en-expanded");
});
