// In-page banner and link badges on local pages with difficult layouts. These run the banner in the
// page itself; extension.spec.mjs runs it from a real content script for the isolation checks.
import { expect, test } from "@playwright/test";
import { shot } from "./helpers.mjs";

async function open(page, layout, { theme = "light" } = {}) {
    await page.emulateMedia({ colorScheme: theme });
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(`/qa/pages/${layout}.html?open=1`);
    await page.waitForFunction(() => window.__pfReady);
}

const rects = (page) => page.evaluate(() => Object.fromEntries([...document.querySelectorAll("[id]")]
    .map((el) => [el.id, JSON.stringify(el.getBoundingClientRect())])));

// The element at the banner's centre is the banner's host (it is on top of the page)
const bannerOnTop = (page) => page.evaluate(() => {
    const host = document.querySelector("phishfinder-banner");
    if (!host) return false;
    // The host element is display: inline with no box of its own, so look where the card is drawn
    const x = window.innerWidth - 16 - 100;
    const y = window.innerHeight - 16 - 40;
    return document.elementFromPoint(x, y) === host;
});

for (const layout of ["plain", "zindex", "fixed", "reset", "dark"]) {
    test(`banner on the '${layout}' page: on top, readable, and the page layout is unchanged`, async ({ page }) => {
        await open(page, layout, { theme: layout === "dark" ? "dark" : "light" });
        const before = await rects(page);
        await page.evaluate(() => window.__pfShow("danger"));
        expect(await rects(page)).toEqual(before);
        expect(await bannerOnTop(page)).toBe(true);
        await shot(page, `banner-${layout}`);
    });
}

test("QA-15: on a page whose <html> has a transform, the banner is still in the corner of the screen", async ({ page }) => {
    await open(page, "transform");
    await page.evaluate(() => window.__pfShow("danger"));
    await shot(page, "banner-transform");
    expect(await bannerOnTop(page)).toBe(true);
});

test("suspicious and dangerous banners, light and dark", async ({ page }) => {
    for (const theme of ["light", "dark"]) {
        for (const fixture of ["suspicious", "danger"]) {
            await open(page, "plain", { theme });
            await page.evaluate((f) => window.__pfShow(f), fixture);
            await page.getByRole("button", { name: "Vì sao?" }).click();
            await shot(page, `banner-${fixture}-${theme}-why`);
        }
    }
});

test("'Vì sao?' opens and closes the reasons; × closes the banner and calls onClose once", async ({ page }) => {
    await open(page, "plain");
    await page.evaluate(() => window.__pfShow("danger", { onClose: () => { window.__closed = (window.__closed ?? 0) + 1; } }));
    const why = page.getByRole("button", { name: "Vì sao?" });
    await expect(why).toHaveAttribute("aria-expanded", "false");
    await why.click();
    await expect(why).toHaveAttribute("aria-expanded", "true");
    await expect(page.getByRole("listitem")).toHaveCount(3);
    await page.getByRole("button", { name: "Đóng" }).click();
    await expect(page.locator("phishfinder-banner")).toHaveCount(0);
    expect(await page.evaluate(() => window.__closed)).toBe(1);
});

test("QA-09: Esc closes the banner", async ({ page }) => {
    await open(page, "plain");
    await page.evaluate(() => window.__pfShow("danger"));
    await page.getByRole("button", { name: "Đóng" }).focus();
    await page.keyboard.press("Escape");
    await expect(page.locator("phishfinder-banner")).toHaveCount(0, { timeout: 1000 });
});

test("QA-10: showing the banner twice for the same page does not stack two banners", async ({ page }) => {
    await open(page, "plain");
    await page.evaluate(() => { window.__pfShow("danger"); window.__pfShow("danger"); });
    await expect(page.locator("phishfinder-banner")).toHaveCount(1, { timeout: 1000 });
});

test("the banner has the role alert (danger) or status (suspicious) and a named close button", async ({ page }) => {
    await open(page, "plain");
    await page.evaluate(() => window.__pfShow("danger"));
    await expect(page.getByRole("alert")).toContainText("Trang này có dấu hiệu lừa đảo");
    await page.evaluate(() => window.__pfLast.close());
    await page.evaluate(() => window.__pfShow("suspicious"));
    await expect(page.getByRole("status")).toContainText("Trang này trông hơi lạ");
});

test("link badges sit next to the link without moving the text around them much", async ({ page }) => {
    await open(page, "plain");
    await page.evaluate(() => { window.__pfBadge("#link1", "suspicious", "suspicious"); window.__pfBadge("#link2", "dangerous", "danger"); });
    await expect(page.locator("phishfinder-badge")).toHaveCount(2);
    await shot(page.locator("#content"), "badges-plain");
    await open(page, "reset");
    await page.evaluate(() => { window.__pfBadge("#link1", "suspicious", "suspicious"); window.__pfBadge("#link2", "dangerous", "danger"); });
    await shot(page.locator("#content"), "badges-reset");
});

test("reduced motion: the banner does not animate", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await open(page, "plain");
    await page.evaluate(() => window.__pfShow("danger"));
    // The card is inside a closed shadow root; its animation is visible through getAnimations()
    const running = await page.evaluate(() => document.getAnimations().length);
    expect(running).toBe(0);
});

test("showing and closing the banner 300 times leaves no nodes behind", async ({ page }) => {
    await open(page, "plain");
    const client = await page.context().newCDPSession(page);
    await client.send("Performance.enable");
    const nodes = async () => {
        await client.send("HeapProfiler.collectGarbage");
        const { metrics } = await client.send("Performance.getMetrics");
        return Object.fromEntries(metrics.map((m) => [m.name, m.value]));
    };
    await page.evaluate(() => { for (let i = 0; i < 20; i += 1) { window.__pfShow("danger"); window.__pfLast.close(); } });
    const before = await nodes();
    await page.evaluate(() => { for (let i = 0; i < 300; i += 1) { window.__pfShow("danger"); window.__pfLast.close(); } });
    const after = await nodes();
    test.info().annotations.push({ type: "memory", description: JSON.stringify({
        nodesBefore: before.Nodes, nodesAfter: after.Nodes, listenersBefore: before.JSEventListeners, listenersAfter: after.JSEventListeners,
        heapBeforeKB: Math.round(before.JSHeapUsedSize / 1024), heapAfterKB: Math.round(after.JSHeapUsedSize / 1024) }) });
    expect(after.Nodes - before.Nodes).toBeLessThan(200);
    expect(after.JSEventListeners - before.JSEventListeners).toBeLessThan(10);
});
