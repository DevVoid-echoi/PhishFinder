// Frontend security: text a scammer controls (host, brand, days, suffix, rule names) must stay text
// on every screen, no dangerous DOM API may take page data, and a page must not be able to silence
// the in-page warning with its own CSS or a modal dialog.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, test } from "@playwright/test";
import { openPopup, openWarning, shot, watchProblems } from "./helpers.mjs";

const UI = fileURLToPath(new URL("../../extension/ui", import.meta.url));
const files = (dir) => readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? files(path) : [path];
});

test("no eval, new Function, document.write, outerHTML or insertAdjacentHTML in the UI; innerHTML only for our own SVG", () => {
    const hits = [];
    for (const file of files(UI).filter((f) => f.endsWith(".js"))) {
        readFileSync(file, "utf8").split("\n").forEach((line, i) => {
            if (/\beval\(|new Function|document\.write|outerHTML|insertAdjacentHTML|dangerouslySetInnerHTML/.test(line)) hits.push(`${file}:${i + 1}`);
            if (/innerHTML/.test(line) && !/innerHTML = duckSvg\(/.test(line)) hits.push(`${file}:${i + 1}`);
        });
    }
    expect(hits).toEqual([]);
});

test("the UI loads nothing from the internet (fonts, images, scripts)", () => {
    const remote = [];
    for (const file of files(UI).filter((f) => /\.(js|css|html)$/.test(f))) {
        readFileSync(file, "utf8").split("\n").forEach((line, i) => {
            if (/(src|href|url)\s*[=(:]\s*["']?https?:\/\//i.test(line) || /@import\s+url\(["']?https?:/.test(line)) remote.push(`${file}:${i + 1}: ${line.trim()}`);
        });
    }
    expect(remote).toEqual([]);
});

const xssFired = (page) => page.evaluate(() => window.__xss ?? 0);

for (const fixture of ["xss_host", "xss_params"]) {
    test(`popup: ${fixture} stays text`, async ({ page }) => {
        const problems = await watchProblems(page);
        await openPopup(page, { fixture });
        await page.getByRole("button", { name: "Xem chi tiết" }).click();
        await page.waitForTimeout(300);
        expect(await xssFired(page)).toBe(0);
        expect(await page.locator("#app img[src=x], #app svg[onload]").count()).toBe(0);
        await shot(page.locator("#app"), `security-popup-${fixture}`);
        expect(problems).toEqual([]);
    });

    test(`warning page: ${fixture} stays text`, async ({ page }) => {
        await openWarning(page, { fixture });
        await page.waitForTimeout(300);
        expect(await xssFired(page)).toBe(0);
        expect(await page.locator("img[src=x]").count()).toBe(0);
    });

    test(`banner and badge: ${fixture} stays text`, async ({ page }) => {
        await page.goto("/qa/pages/plain.html?open=1");
        await page.waitForFunction(() => window.__pfReady);
        await page.evaluate((f) => { window.__pfShow(f); window.__pfBadge("#link1", "dangerous", f); }, fixture);
        await page.getByRole("button", { name: "Vì sao?" }).click();
        await page.waitForTimeout(300);
        expect(await xssFired(page)).toBe(0);
        await shot(page, `security-banner-${fixture}`);
    });
}

test("a {placeholder} inside a brand name is not filled a second time", async ({ page }) => {
    await openPopup(page, { fixture: "xss_params" });
    await page.getByRole("button", { name: "Xem chi tiết" }).click();
    await expect(page.getByText("Trang mạo danh {days}{brand}{suffix} và đòi đăng nhập")).toBeVisible();
});

test("the banner's shadow root is closed: the page cannot read its text", async ({ page }) => {
    await page.goto("/qa/pages/plain.html");
    await page.waitForFunction(() => window.__pfReady);
    await page.evaluate(() => window.__pfShow("danger"));
    expect(await page.evaluate(() => document.querySelector("phishfinder-banner").shadowRoot)).toBeNull();
});

test("QA-03: a page cannot hide the banner with its own CSS", async ({ page }) => {
    // ?open=1 opens the shadow root, only so that Playwright can find the alert inside it
    await page.goto("/qa/pages/hide.html?open=1");
    await page.waitForFunction(() => window.__pfReady);
    await page.evaluate(() => window.__pfShow("danger"));
    await shot(page, "security-banner-hidden-by-page-css");
    await expect(page.getByRole("alert")).toBeVisible({ timeout: 1000 });
});

test("QA-03: a page cannot cover the banner with a modal <dialog> (top layer)", async ({ page }) => {
    await page.goto("/qa/pages/dialog.html");
    await page.waitForFunction(() => window.__pfReady);
    await page.evaluate(() => { window.__pfShow("danger"); document.getElementById("modal").showModal(); });
    await shot(page, "security-banner-covered-by-dialog");
    const onTop = await page.evaluate(() => document.elementFromPoint(window.innerWidth - 116, window.innerHeight - 56)?.tagName);
    expect(onTop).toBe("PHISHFINDER-BANNER");
});

test("QA-03: a page cannot simply remove the banner", async ({ page }) => {
    await page.goto("/qa/pages/plain.html");
    await page.waitForFunction(() => window.__pfReady);
    await page.evaluate(() => {
        new MutationObserver(() => document.querySelector("phishfinder-banner")?.remove()).observe(document.documentElement, { childList: true });
        window.__pfShow("danger");
    });
    await page.waitForTimeout(500);
    await expect(page.locator("phishfinder-banner")).toHaveCount(1, { timeout: 1000 });
});
