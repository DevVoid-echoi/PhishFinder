// The extension loaded unpacked into Chromium. Part one uses extension/dist exactly as it is built;
// part two uses the QA build (qa/.build/ext), which adds only a banner content script to the real
// manifest, to run the UI with the real chrome.* APIs and a real isolated world.
import { mkdtempSync, readFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium, expect, test } from "@playwright/test";
import { shot, text } from "./helpers.mjs";

const at = (path) => fileURLToPath(new URL(path, import.meta.url));
const DIST = at("../../extension/dist");
const QA_EXT = at("../.build/ext");
const PORT = process.env.QA_PORT ?? 4173;
const LOCAL = `http://localhost:${PORT}`;

async function launch(path, profile = mkdtempSync(join(tmpdir(), "pf-qa-"))) {
    const context = await chromium.launchPersistentContext(profile, {
        channel: "chromium",
        args: [`--disable-extensions-except=${path}`, `--load-extension=${path}`],
    });
    const worker = context.serviceWorkers()[0] ?? await context.waitForEvent("serviceworker");
    const id = new URL(worker.url()).host;
    return { context, worker, id, profile };
}

test("QA-01: the shipped manifest and build include the popup, options, icons, content script and onboarding", () => {
    test.fail(true, "QA-01: only the content script is left: the extension does not draw the banner or the link labels yet");
    const manifest = JSON.parse(readFileSync(at("../../extension/static/manifest.json"), "utf8"));
    const background = readFileSync(at("../../extension/src/background.js"), "utf8");
    const missing = [];
    if (!manifest.action?.default_popup) missing.push("action.default_popup");
    if (!manifest.options_ui && !manifest.options_page) missing.push("options_ui");
    if (!manifest.icons) missing.push("icons");
    if (!manifest.content_scripts) missing.push("content_scripts (banner, badges)");
    if (!existsSync(join(DIST, "ui"))) missing.push("dist/ui (build.mjs does not copy ui/)");
    if (!/onInstalled/.test(background)) missing.push("onboarding on install (runtime.onInstalled)");
    if (!/tabs\.update|declarativeNetRequest|redirect/.test(background)) missing.push("the warning page is never opened");
    if (!/onMessage|onConnect/.test(background)) missing.push("no message handler for the popup");
    test.info().annotations.push({ type: "missing", description: missing.join("; ") });
    expect(missing).toEqual([]);
});

test.describe("extension/dist as built", () => {
    test("the service worker survives http, file, data, about, chrome:// and PDF pages without an error, and logs nothing", async () => {
        const { context, worker } = await launch(DIST);
        await worker.evaluate(() => {
            globalThis.__qa = { errors: [], logs: [] };
            const log = console.log;
            console.log = (...args) => { globalThis.__qa.logs.push(args.join(" ")); log(...args); };
            self.addEventListener("error", (e) => globalThis.__qa.errors.push(String(e.message)));
            self.addEventListener("unhandledrejection", (e) => globalThis.__qa.errors.push(String(e.reason)));
        });
        const page = await context.newPage();
        const urls = [`${LOCAL}/qa/pages/plain.html?q=${"a".repeat(3000)}`, pathToFileURL(at("../pages/plain.html")).href, "about:blank",
            "data:text/html,<p>data</p>", "chrome://version", `${LOCAL}/qa/pages/sample.pdf`, "chrome://newtab", `${LOCAL}/qa/pages/dark.html`];
        for (const url of urls) {
            await page.goto(url).catch(() => {});
            await page.waitForTimeout(300);
        }
        const qa = await worker.evaluate(() => globalThis.__qa);
        test.info().annotations.push({ type: "service-worker", description: JSON.stringify(qa) });
        await context.close();
        expect(qa.errors).toEqual([]);
        expect(qa.logs).toEqual([]); // QA-27: the worker no longer logs anything about the pages it checks
    });

    test("permissions are only webNavigation and storage, and the only host is the local API", () => {
        const manifest = JSON.parse(readFileSync(join(DIST, "manifest.json"), "utf8"));
        expect(manifest.permissions).toEqual(["webNavigation", "storage"]);
        expect(manifest.host_permissions).toEqual(["http://127.0.0.1:8000/*"]);
        expect(manifest.web_accessible_resources).toBeUndefined();
        expect(manifest.content_security_policy).toBeUndefined(); // the strict MV3 default applies
    });
});

test.describe("QA build: the UI with the real chrome.* APIs", () => {
    let ext;
    test.beforeAll(async () => { ext = await launch(QA_EXT); });
    test.afterAll(async () => { await ext.context.close(); });

    test("popup page opens fast, under the extension CSP, with no error (opened as a tab it looks at itself: unsupported)", async () => {
        const page = await ext.context.newPage();
        const problems = [];
        page.on("pageerror", (e) => problems.push(e.message));
        page.on("console", (m) => { if (m.type() === "error") problems.push(m.text()); });
        await page.setViewportSize({ width: 360, height: 600 });
        await page.goto(`chrome-extension://${ext.id}/ui/popup/popup.html`);
        await expect(page.locator(".pf-hero__title")).toHaveText(text("status.unsupported.title"));
        const timing = await page.evaluate(() => {
            const nav = performance.getEntriesByType("navigation")[0];
            const fcp = performance.getEntriesByName("first-contentful-paint")[0];
            return { domContentLoaded: Math.round(nav.domContentLoadedEventEnd), load: Math.round(nav.loadEventEnd), firstContentfulPaint: Math.round(fcp?.startTime ?? -1) };
        });
        test.info().annotations.push({ type: "popup-timing-ms", description: JSON.stringify(timing) });
        await shot(page.locator("#app"), "extension-popup-real-bridge");
        expect(problems).toEqual([]);
        expect(timing.firstContentfulPaint).toBeLessThan(500);
        await page.close();
    });

    test("options: settings are kept in chrome.storage and survive closing and reopening the browser", async () => {
        const first = await launch(QA_EXT);
        let page = await first.context.newPage();
        await page.goto(`chrome-extension://${first.id}/ui/options/options.html`);
        await page.getByRole("switch", { name: text("options.feature.facebook_badges.title") }).click();
        await page.getByRole("textbox", { name: text("options.trusted") }).fill("congty.example");
        await page.getByRole("button", { name: "Thêm" }).click();
        await expect(page.locator(".pf-trusted__item")).toHaveCount(1);
        await first.context.close();
        const again = await launch(QA_EXT, first.profile);
        page = await again.context.newPage();
        await page.goto(`chrome-extension://${again.id}/ui/options/options.html`);
        await expect(page.getByRole("switch", { name: text("options.feature.facebook_badges.title") })).not.toBeChecked();
        await expect(page.locator(".pf-trusted__item")).toHaveText([/^congty\.example×/]); // then the hidden "Xoá …" name
        const stored = await again.worker.evaluate(() => chrome.storage.local.get("settings"));
        await again.context.close();
        expect(stored.settings.trusted).toEqual(["congty.example"]);
    });

    test("QA-06: a public suffix (com.vn) cannot be added as a trusted site; a real domain under it can", async () => {
        const page = await ext.context.newPage();
        await page.goto(`chrome-extension://${ext.id}/ui/options/options.html`);
        const input = page.getByRole("textbox", { name: text("options.trusted") });
        await input.fill("com.vn");
        await page.getByRole("button", { name: "Thêm" }).click();
        await expect(page.locator(".pf-trusted__error")).toContainText("com.vn là đuôi tên miền");
        await expect(page.locator(".pf-trusted__item", { hasText: /^com\.vn×/ })).toHaveCount(0);
        await input.fill("congty-qa06.com.vn");
        await page.getByRole("button", { name: "Thêm" }).click();
        await expect(page.locator(".pf-trusted__item", { hasText: "congty-qa06.com.vn" })).toHaveCount(1);
        await page.close();
    });

    test("warning page opened in a fresh tab: 'Quay lại an toàn' leaves the warning (to the new tab page)", async () => {
        // The background opens the onboarding tab on install, so wait for the warning tab itself
        const opened = ext.context.waitForEvent("page", { predicate: (p) => p.url().includes("warning.html") });
        await ext.worker.evaluate((url) => chrome.tabs.create({ url }), `chrome-extension://${ext.id}/ui/warning/warning.html?host=vietcombank-xacthuc.example`);
        const page = await opened;
        await page.locator(".pf-warning__title").waitFor();
        expect(await page.evaluate(() => history.length)).toBe(1);
        await page.keyboard.press("Enter");
        await page.waitForURL((url) => !url.href.includes("warning.html"), { timeout: 5000 });
        test.info().annotations.push({ type: "went-to", description: page.url() });
        await page.close();
    });

    test("onboarding opened by the extension closes itself with 'Bỏ qua'", async () => {
        const opened = ext.context.waitForEvent("page");
        await ext.worker.evaluate((url) => chrome.tabs.create({ url }), `chrome-extension://${ext.id}/ui/onboarding/onboarding.html`);
        const page = await opened;
        const closed = page.waitForEvent("close", { timeout: 5000 });
        await page.getByRole("button", { name: "Bỏ qua" }).click();
        await closed;
    });

    test("a web page cannot frame the warning page (no clickjacking of 'Vẫn mở trang')", async () => {
        const page = await ext.context.newPage();
        await page.goto(`${LOCAL}/qa/pages/plain.html`);
        await page.evaluate((src) => {
            const f = document.createElement("iframe");
            f.src = src;
            f.style.cssText = "width:600px;height:400px";
            document.body.append(f);
        }, `chrome-extension://${ext.id}/ui/warning/warning.html?host=x.example`);
        await page.waitForTimeout(1000);
        const framed = [];
        for (const frame of page.frames().slice(1)) framed.push(await frame.locator(".pf-warning__title").count().catch(() => 0));
        test.info().annotations.push({ type: "frames", description: page.frames().map((f) => f.url()).join(" | ") });
        expect(framed.every((n) => n === 0)).toBe(true);
        await page.close();
    });

    const bannerHost = (page) => page.evaluate(() => {
        const host = document.querySelector("phishfinder-banner");
        if (!host) return { present: false };
        return { present: true, shadowRoot: host.shadowRoot === null ? "closed" : "open",
            onTop: document.elementFromPoint(window.innerWidth - 116, window.innerHeight - 56) === host };
    });

    test("the banner from a content script: shown on top, shadow root closed to the page", async () => {
        const page = await ext.context.newPage();
        await page.setViewportSize({ width: 1280, height: 800 });
        await page.goto(`${LOCAL}/qa/pages/zindex.html?pf=danger`);
        await expect.poll(() => bannerHost(page)).toEqual({ present: true, shadowRoot: "closed", onTop: true });
        await shot(page, "extension-banner-content-script");
        await page.close();
    });

    test("a page that patches attachShadow and CSSStyleSheet before us cannot capture the banner", async () => {
        const page = await ext.context.newPage();
        await page.goto(`${LOCAL}/qa/pages/patch.html?pf=danger`);
        await expect.poll(() => bannerHost(page)).toMatchObject({ present: true, shadowRoot: "closed" });
        expect(await page.evaluate(() => [window.__stolen ?? 0, window.__stolenCss ?? 0])).toEqual([0, 0]);
        await page.close();
    });

    test("the banner works on a page that enforces Trusted Types", async () => {
        const page = await ext.context.newPage();
        await page.goto(`${LOCAL}/qa/pages/tt-plain.html?pf=danger`);
        await expect.poll(() => bannerHost(page)).toMatchObject({ present: true, onTop: true });
        await shot(page, "extension-banner-trusted-types");
        await page.close();
    });

    test("QA-03: from a real content script too, the page's CSS cannot hide the banner", async () => {
        const page = await ext.context.newPage();
        await page.goto(`${LOCAL}/qa/pages/hide.html?pf=danger`);
        await page.waitForTimeout(500);
        expect(await bannerHost(page)).toMatchObject({ present: true, onTop: true });
        await page.close();
    });
});
