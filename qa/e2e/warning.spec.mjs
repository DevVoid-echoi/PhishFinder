// Full-page warning: the serious message, "Quay lại an toàn" with and without history, and the
// "vẫn tiếp tục" link that must never fire by accident (Enter, a double click).
import { expect, test } from "@playwright/test";
import { openWarning, pfLog, shot, text, watchProblems } from "./helpers.mjs";

for (const theme of ["light", "dark"]) {
    for (const lang of ["vi", "en"]) {
        test(`warning page (${theme}, ${lang})`, async ({ page }) => {
            const problems = await watchProblems(page);
            await page.emulateMedia({ colorScheme: theme });
            await page.setViewportSize({ width: 1280, height: 900 });
            await openWarning(page, { fixture: "danger" }, { lang });
            await expect(page.locator(".pf-warning__title")).toHaveText(text("warning.title", {}, lang));
            await expect(page.locator(".pf-warning__host")).toHaveText("vietcombank-xacthuc.example");
            await expect(page.locator(".pf-reasons__item")).toHaveCount(4);
            await shot(page, `warning-danger-${theme}-${lang}`);
            expect(problems).toEqual([]);
        });
    }
}

test("the serious sentences come first, the joke last", async ({ page }) => {
    await openWarning(page, { fixture: "danger" });
    const texts = await page.locator(".pf-warning > h1, .pf-warning > p").allTextContents();
    expect(texts[0]).toBe(text("warning.title"));
    expect(texts[1]).toBe(text("warning.lead"));
    expect(texts.at(-1)).toBe(text("warning.joke"));
});

test("'Quay lại an toàn' has the focus, so Enter goes back and never continues", async ({ page }) => {
    await openWarning(page, { fixture: "danger" }, { from: "/qa/pages/plain.html" });
    await expect(page.getByRole("button", { name: text("warning.back") })).toBeFocused();
    await page.keyboard.press("Enter");
    await page.waitForURL("**/qa/pages/plain.html");
});

test("with no history, 'Quay lại an toàn' sends the tab to the new tab page", async ({ page }) => {
    await page.goto("/qa/pages/plain.html");
    const [tab] = await Promise.all([page.waitForEvent("popup"), page.evaluate(() => { window.open("about:blank"); })]);
    // Outside the extension there is no chrome.tabs: record what the bridge asks for instead
    await tab.addInitScript(() => {
        globalThis.chrome = { ...globalThis.chrome, tabs: { update: (props) => { globalThis.__wentTo = props.url; } } };
    });
    const problems = await watchProblems(tab);
    await openWarning(tab, { fixture: "danger" });
    test.info().annotations.push({ type: "history.length", description: String(await tab.evaluate(() => history.length)) });
    await tab.getByRole("button", { name: text("warning.back") }).click();
    expect(await tab.evaluate(() => globalThis.__wentTo)).toBe("chrome://newtab");
    expect(problems).toEqual([]);
});

test("'vẫn tiếp tục' asks for confirmation before it continues", async ({ page }) => {
    await openWarning(page, { fixture: "danger" });
    await page.getByRole("button", { name: text("warning.proceed") }).click();
    expect((await pfLog(page)).some(([n]) => n === "proceed")).toBe(false);
    await shot(page, "warning-confirm");
    await page.getByRole("button", { name: text("warning.proceed.yes") }).click();
    expect(await pfLog(page)).toContainEqual(["proceed", "http://blocked.example/login"]);
});

test("Enter pressed right after opening the confirmation does not continue", async ({ page }) => {
    await openWarning(page, { fixture: "danger" });
    await page.getByRole("button", { name: text("warning.proceed") }).focus();
    await page.keyboard.press("Enter");
    await page.keyboard.press("Enter");
    expect((await pfLog(page)).some(([n]) => n === "proceed")).toBe(false);
});

test("a double click on 'vẫn tiếp tục' does not continue at once", async ({ page }) => {
    await openWarning(page, { fixture: "danger" });
    const link = page.getByRole("button", { name: text("warning.proceed") });
    const before = await link.boundingBox();
    await link.dblclick();
    const yes = await page.getByRole("button", { name: text("warning.proceed.yes") }).boundingBox();
    const overlap = !(yes.x > before.x + before.width || yes.x + yes.width < before.x || yes.y > before.y + before.height || yes.y + yes.height < before.y);
    test.info().annotations.push({ type: "geometry", description: JSON.stringify({ before, yes, overlap }) });
    expect((await pfLog(page)).some(([n]) => n === "proceed")).toBe(false);
});

test("QA-22: after 'vẫn tiếp tục' the keyboard focus moves into the confirmation", async ({ page }) => {
    await openWarning(page, { fixture: "danger" });
    await page.getByRole("button", { name: text("warning.proceed") }).focus();
    await page.keyboard.press("Enter");
    const focused = await page.evaluate(() => document.activeElement?.closest(".pf-warning__confirm") !== null);
    expect(focused).toBe(true);
});

test("if the background fails, the warning still shows, with the host from ?host=", async ({ page }) => {
    await openWarning(page, { mode: "throw" });
    await expect(page.locator(".pf-warning__title")).toHaveText(text("warning.title"));
    await expect(page.locator(".pf-warning__host")).toHaveText("vietcombank-xacthuc.example");
});

test("QA-05: if the background never answers, the warning still shows", async ({ page }) => {
    await openWarning(page, { mode: "hang" }, { wait: false });
    await shot(page, "warning-background-hangs");
    await expect(page.locator(".pf-warning__title")).toBeVisible({ timeout: 2000 });
    await expect(page.getByRole("button", { name: text("warning.back") })).toBeVisible();
});
