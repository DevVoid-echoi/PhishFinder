// Smoke test of every screen in the Google Chrome installed on this machine (stable channel).
// Branded Chrome no longer loads unpacked extensions from the command line, so this runs the pages
// from the local server, like the "pages" project does in Chromium.
import { expect, test } from "@playwright/test";
import { openOnboarding, openOptions, openPopup, openWarning, shot, text, watchProblems } from "./helpers.mjs";

test("popup, warning, options and onboarding render without errors in Chrome stable", async ({ page, browser }) => {
    test.info().annotations.push({ type: "browser", description: `Chrome ${browser.version()}` });
    const problems = await watchProblems(page);
    await openPopup(page, { fixture: "danger" });
    await expect(page.locator(".pf-hero__title")).toHaveText(text("status.danger.title"));
    await shot(page.locator("#app"), "chrome-stable-popup-danger");
    await openWarning(page, { fixture: "danger" });
    await expect(page.locator(".pf-warning__title")).toBeVisible();
    await openOptions(page);
    await openOnboarding(page);
    expect(problems).toEqual([]);
});

test("the banner renders in Chrome stable", async ({ page }) => {
    await page.goto("/qa/pages/plain.html?open=1");
    await page.waitForFunction(() => window.__pfReady);
    await page.evaluate(() => window.__pfShow("danger"));
    await expect(page.getByRole("alert")).toBeVisible();
});
