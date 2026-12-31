// Popup: the duck, colours and texts for every state, the buttons, and how it copes with a
// background that is slow, fails or never answers. QA-xx in a test name is the bug in qa/QA_REPORT.md;
// test.fail() marks a test that shows a known bug: it starts passing (and is reported) once fixed.
import { expect, test } from "@playwright/test";
import { openPopup, pfLog, shot, text, watchProblems } from "./helpers.mjs";

// fixture: [duck mood, card tone, title key]
const STATES = {
    safe: ["safe", "safe", "status.safe.title"],
    suspicious: ["suspicious", "suspicious", "status.suspicious.title"],
    danger: ["danger", "danger", "status.danger.title"],
    scanning: ["scanning", "plain", "status.scanning.title"],
    offline: ["offline", "plain", "status.offline.title"],
    offline_danger: ["danger", "danger", "status.danger.title"],
    trusted: ["safe", "safe", "status.trusted.title"],
    unsupported: ["offline", "plain", "status.unsupported.title"],
    error: ["offline", "plain", "status.error.title"],
};

for (const theme of ["light", "dark"]) {
    for (const [name, [mood, tone, titleKey]] of Object.entries(STATES)) {
        test(`popup ${name} (${theme}): duck, colour and title`, async ({ page }) => {
            const problems = await watchProblems(page);
            await page.emulateMedia({ colorScheme: theme });
            await openPopup(page, name === "scanning" ? { fixture: name, mode: "hang" } : { fixture: name });
            await expect(page.locator(".pf-hero__title")).toHaveText(text(titleKey));
            await expect(page.locator(`.pf-hero svg.pf-duck--${mood}`)).toBeVisible();
            await expect(page.locator(`.pf-hero.pf-card--${tone}`)).toBeVisible();
            await shot(page.locator("#app"), `popup-${name}-${theme}`);
            expect(problems).toEqual([]);
        });
    }
}

test("popup in English", async ({ page }) => {
    await openPopup(page, { fixture: "danger" }, { lang: "en" });
    await expect(page.locator(".pf-hero__title")).toHaveText(text("status.danger.title", {}, "en"));
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await shot(page.locator("#app"), "popup-danger-en");
});

test("danger: host, score and the three strongest reasons match the data", async ({ page }) => {
    await openPopup(page, { fixture: "danger" });
    await expect(page.locator(".pf-hero__host")).toHaveText("vietcombank-xacthuc.example");
    await expect(page.locator(".pf-meter__value")).toHaveText("100/100");
    await expect(page.locator(".pf-badge")).toHaveText("Nguy hiểm");
    await expect(page.locator(".pf-reasons__item")).toHaveText([
        "Giả mạo tên Vietcombank", "Tên miền mới tạo 3 ngày trước", "Trang đòi mã OTP hoặc số thẻ"]);
    await expect(page.locator(".pf-reasons__more")).toHaveText("và 2 dấu hiệu khác");
    // The serious sentence comes before the joke
    const order = await page.locator(".pf-hero p").allTextContents();
    expect(order[0]).toBe(text("status.danger.body"));
});

test("'Xem chi tiết' shows every reason and the technical details, then hides them", async ({ page }) => {
    await openPopup(page, { fixture: "danger" });
    const details = page.getByRole("button", { name: "Xem chi tiết" });
    await expect(details).toHaveAttribute("aria-expanded", "false");
    await details.click();
    await expect(page.locator(".pf-reasons__item")).toHaveCount(5);
    await expect(page.locator(".pf-tech li")).toHaveCount(5);
    await expect(page.getByRole("button", { name: "Thu gọn" })).toHaveAttribute("aria-expanded", "true");
    await shot(page.locator("#app"), "popup-danger-expanded");
    await page.getByRole("button", { name: "Thu gọn" }).click();
    await expect(page.locator(".pf-reasons__item")).toHaveCount(3);
});

test("'Báo cáo trang này' sends the verdict and thanks the user", async ({ page }) => {
    await openPopup(page, { fixture: "danger", reportDelayMs: 300 });
    await page.getByRole("button", { name: "Báo cáo trang này" }).click();
    await expect(page.getByRole("button", { name: text("report.false_positive") })).toBeVisible();
    await shot(page.locator("#app"), "popup-report-open");
    await page.getByRole("button", { name: text("report.phishing") }).click();
    await expect(page.getByRole("button", { name: text("report.phishing") })).toBeDisabled();
    await expect(page.getByRole("status")).toHaveText(text("report.thanks"));
    expect(await pfLog(page)).toContainEqual(["sendReport", "confirmed_phishing", "vietcombank-xacthuc.example"]);
});

test("a safe page can be reported as phishing, but not as a false alarm", async ({ page }) => {
    await openPopup(page, { fixture: "safe" });
    await page.getByRole("button", { name: "Báo cáo trang này" }).click();
    await expect(page.getByRole("button", { name: text("report.phishing") })).toBeVisible();
    await expect(page.getByRole("button", { name: text("report.false_positive") })).toHaveCount(0);
    await page.getByRole("button", { name: text("report.cancel") }).click();
    await expect(page.getByRole("button", { name: "Báo cáo trang này" })).toBeVisible();
});

test("a failed report says so", async ({ page }) => {
    await openPopup(page, { fixture: "danger", reportMode: "throw" });
    await page.getByRole("button", { name: "Báo cáo trang này" }).click();
    await page.getByRole("button", { name: text("report.phishing") }).click();
    await expect(page.getByRole("status")).toHaveText(text("report.failed"));
});

test("QA-21: after a failed report the user can try again without reopening the popup", async ({ page }) => {
    await openPopup(page, { fixture: "danger", reportMode: "throw" });
    await page.getByRole("button", { name: "Báo cáo trang này" }).click();
    await page.getByRole("button", { name: text("report.phishing") }).click();
    await expect(page.getByRole("status")).toHaveText(text("report.failed"));
    await expect(page.getByRole("button", { name: /Báo cáo|Thử lại|Đây là trang lừa đảo/ })).toBeVisible({ timeout: 1000 });
});

test("QA-19: a report the background never answers does not leave the buttons disabled forever", async ({ page }) => {
    await page.clock.install();
    await openPopup(page, { fixture: "danger", reportMode: "hang" });
    await page.getByRole("button", { name: "Báo cáo trang này" }).click();
    await page.getByRole("button", { name: text("report.phishing") }).click();
    await page.clock.runFor(30_000);
    await expect(page.getByRole("status")).toBeVisible({ timeout: 1000 });
});

test("the settings button calls openSettings", async ({ page }) => {
    await openPopup(page, { fixture: "safe" });
    await page.getByRole("button", { name: "Cài đặt" }).click();
    expect(await pfLog(page)).toContainEqual(["openSettings"]);
});

test.describe("message passing", () => {
    test("a slow background: the scanning duck first, then the result", async ({ page }) => {
        await page.clock.install();
        await openPopup(page, { fixture: "danger", delayMs: 3000 });
        await expect(page.locator(".pf-hero__title")).toHaveText(text("status.scanning.title"));
        await page.clock.runFor(3100);
        await expect(page.locator(".pf-hero__title")).toHaveText(text("status.danger.title"));
    });

    test("an error from the background shows the error state", async ({ page }) => {
        await openPopup(page, { mode: "throw" });
        await expect(page.locator(".pf-hero__title")).toHaveText(text("status.error.title"));
    });

    test("no answer (undefined) shows the error state", async ({ page }) => {
        await openPopup(page, { mode: "undefined" });
        await expect(page.locator(".pf-hero__title")).toHaveText(text("status.error.title"));
    });

    test("'still scanning' is asked again until the result comes", async ({ page }) => {
        await page.clock.install();
        await openPopup(page, { sequence: ["scanning", "scanning", "scanning", "danger"] });
        await page.clock.runFor(3500);
        await expect(page.locator(".pf-hero__title")).toHaveText(text("status.danger.title"));
        expect((await pfLog(page)).filter(([name]) => name === "getPopupModel")).toHaveLength(4);
    });

    test("'still scanning' for ever ends in the error state after 15 tries", async ({ page }) => {
        await page.clock.install();
        await openPopup(page, { fixture: "scanning" });
        await page.clock.runFor(16_000);
        await expect(page.locator(".pf-hero__title")).toHaveText(text("status.error.title"));
    });

    test("QA-07: a background that never answers does not leave the popup scanning for ever", async ({ page }) => {
        await page.clock.install();
        await openPopup(page, { mode: "hang" });
        await page.clock.runFor(30_000);
        await expect(page.locator(".pf-hero__title")).not.toHaveText(text("status.scanning.title"), { timeout: 1000 });
    });
});
