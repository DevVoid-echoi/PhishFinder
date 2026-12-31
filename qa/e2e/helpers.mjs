// Shared helpers for the QA tests: open a UI page with a mocked bridge, take screenshots, collect
// errors and CSP violations, and fake chrome.storage.
import { readFileSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { setLocale, t } from "../../extension/ui/i18n.js";

const at = (path) => fileURLToPath(new URL(path, import.meta.url));
export const SHOTS = at("../screenshots");
mkdirSync(SHOTS, { recursive: true });

const MOCKS = {
    popup: readFileSync(at("../mocks/popup-bridge.js"), "utf8"),
    warning: readFileSync(at("../mocks/warning-bridge.js"), "utf8"),
};

// Texts of the UI in a language, for assertions
export function text(key, params, lang = "vi") {
    setLocale(lang);
    const value = t(key, params);
    setLocale("vi");
    return value;
}

export async function shot(target, name) {
    await target.screenshot({ path: `${SHOTS}/${name}.png`, animations: "disabled" });
}

// Records page errors, console errors and CSP violations in page.__problems
export async function watchProblems(page) {
    const problems = [];
    page.on("pageerror", (err) => problems.push(`pageerror: ${err.message}`));
    page.on("console", (msg) => { if (msg.type() === "error") problems.push(`console: ${msg.text()}`); });
    await page.addInitScript(() => {
        document.addEventListener("securitypolicyviolation", (e) => {
            console.error(`CSP violation: ${e.violatedDirective} ${e.blockedURI}`);
        });
    });
    return problems;
}

async function configure(page, cfg, lang) {
    await page.addInitScript(([c, l]) => {
        globalThis.__PF__ = c;
        globalThis.__PF_LOG__ = [];
        Object.defineProperty(navigator, "languages", { get: () => [l === "en" ? "en-US" : "vi-VN"], configurable: true });
    }, [cfg, lang]);
}

// Opens the real popup page; its bridge answers with the fixture or behaviour in cfg
export async function openPopup(page, cfg = {}, { lang = "vi", wait = true } = {}) {
    await page.route("**/extension/ui/popup/bridge.js", (route) =>
        route.fulfill({ contentType: "text/javascript", body: MOCKS.popup }));
    await configure(page, cfg, lang);
    await page.setViewportSize({ width: 360, height: 760 });
    await page.goto("/extension/ui/popup/popup.html");
    if (wait) await page.locator(".pf-hero__title").waitFor();
}

export async function openWarning(page, cfg = {}, { lang = "vi", wait = true, from } = {}) {
    await page.route("**/extension/ui/warning/bridge.js", (route) =>
        route.fulfill({ contentType: "text/javascript", body: MOCKS.warning }));
    await configure(page, cfg, lang);
    if (from) await page.goto(from);
    await page.goto("/extension/ui/warning/warning.html?host=vietcombank-xacthuc.example");
    if (wait) await page.locator(".pf-warning__title").waitFor();
}

// A fake chrome.storage.local kept in localStorage, so it survives a reload of the page.
// opts: { delayMs, failGet, failSet, initial }
export async function fakeStorage(page, opts = {}) {
    await page.addInitScript((o) => {
        const KEY = "__pf_storage";
        if (o.initial && !localStorage.getItem(KEY)) localStorage.setItem(KEY, JSON.stringify(o.initial));
        const read = () => JSON.parse(localStorage.getItem(KEY) ?? "{}");
        const wait = () => new Promise((r) => setTimeout(r, o.delayMs ?? 0));
        globalThis.__PF_SETS__ = 0;
        globalThis.chrome = { storage: { local: {
            async get(key) { await wait(); if (o.failGet) throw new Error("get failed"); const all = read(); return key in all ? { [key]: all[key] } : {}; },
            async set(items) { await wait(); globalThis.__PF_SETS__ += 1; if (o.failSet) throw new Error("set failed"); localStorage.setItem(KEY, JSON.stringify({ ...read(), ...items })); },
        } } };
        globalThis.__pfStored = () => read();
    }, opts);
}

export async function openOptions(page, storageOpts = {}, { lang = "vi" } = {}) {
    await fakeStorage(page, storageOpts);
    await configure(page, {}, lang);
    await page.goto("/extension/ui/options/options.html");
    await page.locator(".pf-options__title").waitFor();
}

export async function openOnboarding(page, { lang = "vi" } = {}) {
    await configure(page, {}, lang);
    await page.addInitScript(() => { window.close = () => { globalThis.__PF_LOG__.push(["close"]); }; });
    await page.goto("/extension/ui/onboarding/onboarding.html");
    await page.locator(".pf-onboarding__title").waitFor();
}

export const pfLog = (page) => page.evaluate(() => globalThis.__PF_LOG__);

// The page grew wider than its viewport (a horizontal scrollbar)
export const overflowsX = (page) => page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
