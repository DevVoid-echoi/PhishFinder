// Settings (with a fake chrome.storage kept in localStorage) and the first-run onboarding.
// The real chrome.storage and the extension reload are tested in extension.spec.mjs.
import { expect, test } from "@playwright/test";
import { fakeStorage, openOnboarding, openOptions, openWarning, pfLog, shot, text, watchProblems } from "./helpers.mjs";

const stored = (page) => page.evaluate(() => globalThis.__pfStored().settings);

test.describe("options", () => {
    for (const theme of ["light", "dark"]) {
        test(`renders the defaults (${theme})`, async ({ page }) => {
            const problems = await watchProblems(page);
            await page.emulateMedia({ colorScheme: theme });
            await page.setViewportSize({ width: 1024, height: 1000 });
            await openOptions(page, { initial: { settings: { features: { page_analysis: true }, trusted: ["noibo.congty.example", "truonghoc.example"] } } });
            await expect(page.getByRole("switch", { name: text("options.feature.warning_page.title") })).toBeChecked();
            await expect(page.getByRole("switch", { name: text("options.feature.page_analysis.title") })).toBeChecked();
            await expect(page.locator(".pf-trusted__item")).toHaveCount(2);
            await shot(page, `options-${theme}`);
            expect(problems).toEqual([]);
        });
    }

    test("a switch is saved and still on after a reload", async ({ page }) => {
        await openOptions(page);
        await page.getByRole("switch", { name: text("options.feature.facebook_badges.title") }).click();
        await expect(page.getByRole("status")).toHaveClass(/is-visible/);
        expect((await stored(page)).features.facebook_badges).toBe(false);
        await page.reload();
        await expect(page.getByRole("switch", { name: text("options.feature.facebook_badges.title") })).not.toBeChecked();
    });

    test("trusted sites: add a pasted link, refuse junk, ignore duplicates, remove, and keep after reload", async ({ page }) => {
        await openOptions(page);
        const input = page.getByRole("textbox", { name: text("options.trusted") });
        await input.fill("  https://Shop.Example.com/login?a=1 ");
        await input.press("Enter");
        await expect(page.locator(".pf-trusted__item")).toHaveText([/^shop\.example\.com×/]); // then the hidden "Xoá …" name
        await page.getByRole("textbox", { name: text("options.trusted") }).fill("shop.example.com");
        await page.getByRole("button", { name: "Thêm" }).click();
        await expect(page.locator(".pf-trusted__item")).toHaveCount(1);
        await page.getByRole("textbox", { name: text("options.trusted") }).fill("javascript:alert(1)");
        await page.getByRole("button", { name: "Thêm" }).click();
        await expect(page.getByText(text("options.trusted.invalid"))).toBeVisible();
        await expect(page.getByRole("textbox", { name: text("options.trusted") })).toHaveAttribute("aria-invalid", "true");
        await shot(page, "options-trusted-invalid");
        await page.reload();
        await expect(page.locator(".pf-trusted__item")).toHaveCount(1);
        await page.getByRole("button", { name: "Xoá shop.example.com" }).click();
        await expect(page.getByText(text("options.trusted.empty"))).toBeVisible();
        expect((await stored(page)).trusted).toEqual([]);
    });

    test("QA-23: a Vietnamese IDN (bánhmì.vn) can be added", async ({ page }) => {
        await openOptions(page);
        await page.getByRole("textbox", { name: text("options.trusted") }).fill("bánhmì.vn");
        await page.getByRole("button", { name: "Thêm" }).click();
        await expect(page.locator(".pf-trusted__item")).toHaveCount(1, { timeout: 1000 });
    });

    test("QA-11: when saving the trusted list fails, the page does not say 'Đã lưu'", async ({ page }) => {
        await openOptions(page, { failSet: true });
        await page.getByRole("textbox", { name: text("options.trusted") }).fill("congty.vn");
        await page.getByRole("button", { name: "Thêm" }).click();
        await page.waitForTimeout(100);
        await expect(page.getByRole("status")).not.toHaveClass(/is-visible/, { timeout: 1000 });
    });

    test("when saving a switch fails, the switch goes back and 'Đã lưu' is not shown", async ({ page }) => {
        await openOptions(page, { failSet: true });
        const sw = page.getByRole("switch", { name: text("options.feature.warning_page.title") });
        await sw.click();
        await expect(sw).toBeChecked();
        await expect(page.getByRole("status")).not.toHaveClass(/is-visible/);
    });

    test("QA-12: two quick changes are both saved (no lost update)", async ({ page }) => {
        await openOptions(page, { delayMs: 200 });
        await page.getByRole("switch", { name: text("options.feature.warning_page.title") }).click();
        await page.getByRole("switch", { name: text("options.feature.facebook_badges.title") }).click();
        await page.waitForTimeout(1500);
        const { features } = await stored(page);
        expect([features.warning_page, features.facebook_badges]).toEqual([false, false]);
    });

    test("unreadable settings show the error card", async ({ page }) => {
        await fakeLoadFail(page);
        await expect(page.getByText(text("options.load_failed"))).toBeVisible();
        await shot(page, "options-load-failed");
    });

    test("QA-14: narrow window (320 px, like 400 % zoom): nothing overflows", async ({ page }) => {
        await page.setViewportSize({ width: 320, height: 900 });
        await openOptions(page, { initial: { settings: { trusted: ["mot-ten-mien-rat-dai-cua-cong-ty-ban.example"] } } });
        await shot(page, "options-320px");
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
    });
});

async function fakeLoadFail(page) {
    await page.addInitScript(() => {
        globalThis.chrome = { storage: { local: { get: async () => { throw new Error("x"); }, set: async () => {} } } };
    });
    await page.goto("/extension/ui/options/options.html");
}

test.describe("onboarding", () => {
    for (const theme of ["light", "dark"]) {
        test(`three steps, next and back, focus on each title (${theme})`, async ({ page }) => {
            const problems = await watchProblems(page);
            await page.emulateMedia({ colorScheme: theme });
            await page.setViewportSize({ width: 1024, height: 800 });
            await openOnboarding(page);
            for (const n of [1, 2, 3]) {
                await expect(page.locator(".pf-onboarding__title")).toHaveText(text(`onboarding.${n}.title`));
                await expect(page.locator(".pf-onboarding__title")).toBeFocused();
                await shot(page, `onboarding-step${n}-${theme}`);
                if (n < 3) await page.getByRole("button", { name: "Tiếp" }).click();
            }
            await page.getByRole("button", { name: "Quay lại" }).click();
            await expect(page.locator(".pf-onboarding__title")).toHaveText(text("onboarding.2.title"));
            expect(problems).toEqual([]);
        });
    }

    test("'Bỏ qua' ends the onboarding at once", async ({ page }) => {
        await openOnboarding(page);
        await page.getByRole("button", { name: "Bỏ qua" }).click();
        expect(await pfLog(page)).toContainEqual(["close"]);
    });

    test("'Bắt đầu thôi!' on the last step ends it, and there is no 'Bỏ qua' there", async ({ page }) => {
        await openOnboarding(page);
        await page.getByRole("button", { name: "Tiếp" }).click();
        await page.getByRole("button", { name: "Tiếp" }).click();
        await expect(page.getByRole("button", { name: "Bỏ qua" })).toHaveCount(0);
        await page.getByRole("button", { name: "Bắt đầu thôi!" }).click();
        expect(await pfLog(page)).toContainEqual(["close"]);
    });

    test("in English", async ({ page }) => {
        await page.setViewportSize({ width: 1024, height: 800 });
        await openOnboarding(page, { lang: "en" });
        await expect(page.locator(".pf-onboarding__title")).toHaveText(text("onboarding.1.title", {}, "en"));
        await shot(page, "onboarding-step1-en");
    });
});

// Outside the extension the bridge's isPublicSuffix has no background to ask and always says no: here a
// stand-in answers for com.vn only, to check what the settings page does with the answer. The whole
// path (settings page, bridge, background, suffix list) runs in extension.spec.mjs.
test("QA-06 (screen side): a public suffix is refused with an explanation", async ({ page }) => {
    await fakeStorage(page);
    await page.route("**/extension/ui/options/bridge.js", (route) => route.fulfill({ contentType: "text/javascript",
        body: 'export * from "/extension/ui/options/bridge.js?real"; export const isPublicSuffix = async (h) => h === "com.vn";' }));
    await page.goto("/extension/ui/options/options.html");
    await page.getByRole("textbox").fill("com.vn");
    await page.getByRole("button", { name: "Thêm" }).click();
    await expect(page.locator(".pf-trusted__error")).toContainText("com.vn là đuôi tên miền");
    expect(await page.locator(".pf-trusted__item").count()).toBe(0);
    await page.getByRole("textbox").fill("congty.com.vn");
    await page.getByRole("button", { name: "Thêm" }).click();
    await expect(page.locator(".pf-trusted__item")).toHaveCount(1);
    await expect(page.locator(".pf-trusted__error")).toHaveCount(0);
});

test("QA-25: the tab titles of the warning, settings and onboarding pages follow the language", async ({ page }) => {
    await openWarning(page, { fixture: "danger" }, { lang: "en" });
    await expect(page).toHaveTitle("PhishFinder: warning");
    await openOptions(page, {}, { lang: "en" });
    await expect(page).toHaveTitle("PhishFinder settings");
    await openOnboarding(page, { lang: "en" });
    await expect(page).toHaveTitle("Welcome to PhishFinder");
});
