// Service worker: checks every page the user opens, keeps the result of each tab for the popup,
// shows a badge on the toolbar icon, and sends dangerous pages to the warning page.
import { needsServer, pageModel } from "./check.js";
import { loadLists } from "./lists.js";
import { loadBrands } from "./lookalike.js";
import { loadSuffixList, splitDomain } from "./psl.js";
import { report, reputation } from "./server.js";

const DEFAULT_SETTINGS = { features: { warning_page: true, facebook_badges: true, page_analysis: false }, trusted: [] };
const BADGE = { dangerous: ["!", "#C73744"], suspicious: ["?", "#F5A46A"] };

async function readData(path) {
    const resp = await fetch(chrome.runtime.getURL(path));
    return resp.text();
}

// Loaded each time Chrome starts the service worker (it stops it when idle)
const ctxPromise = (async () => ({
    suffixes: loadSuffixList(await readData("data/public_suffix_list.dat")),
    brands: loadBrands(await readData("data/brands.json")),
    lists: loadLists(JSON.parse(await readData("data/lists.json"))),
    model: JSON.parse(await readData("data/weights.json")),
}))();

// The same key and defaults as ui/options/bridge.js
async function loadSettings() {
    const { settings } = await chrome.storage.local.get("settings");
    return {
        features: { ...DEFAULT_SETTINGS.features, ...settings?.features },
        trusted: settings?.trusted ?? [],
    };
}

// Results live in session storage: they survive the worker stopping and vanish when Chrome closes
async function saveResult(tabId, url, model) {
    await chrome.storage.session.set({ [`tab:${tabId}`]: { url, model } });
    const [text, color] = model.trusted ? ["", ""] : BADGE[model.level] ?? ["", ""];
    await chrome.action.setBadgeText({ tabId, text });
    if (color) await chrome.action.setBadgeBackgroundColor({ tabId, color });
}

async function warnIfDangerous(tabId, url, model, settings) {
    if (model.level !== "dangerous" || model.trusted || !settings.features.warning_page) return;
    const { [`allow:${tabId}`]: allowed } = await chrome.storage.session.get(`allow:${tabId}`);
    if (allowed === model.host) return; // the user chose "continue anyway" for this host in this tab
    await chrome.storage.session.set({ [`blocked:${tabId}`]: { url, model } });
    await chrome.tabs.update(tabId, { url: chrome.runtime.getURL("ui/warning/warning.html") });
}

async function checkPage(tabId, url) {
    const ctx = await ctxPromise;
    const settings = await loadSettings();
    // The local result comes first, so a dangerous page is stopped before it loads; the server is
    // only asked when it could still change the verdict
    let model = pageModel(url, ctx, { trusted: settings.trusted });
    const ask = model.level !== "dangerous" && needsServer(url, ctx);
    if (ask) model.status = "scanning";
    await saveResult(tabId, url, model);
    await warnIfDangerous(tabId, url, model, settings);
    if (!ask) return;
    try {
        const server = await reputation(model.host);
        model = pageModel(url, ctx, { server, trusted: settings.trusted });
    } catch {
        model = pageModel(url, ctx, { status: "offline", trusted: settings.trusted });
    }
    // The user may have moved on while the server answered
    const { [`tab:${tabId}`]: latest } = await chrome.storage.session.get(`tab:${tabId}`);
    if (latest?.url !== url) return;
    await saveResult(tabId, url, model);
    await warnIfDangerous(tabId, url, model, settings);
}

// Listeners must be registered at the top level, so that Chrome wakes the worker for them
chrome.webNavigation.onBeforeNavigate.addListener((details) => {
    // Main frame only, and only web pages (not chrome://, file:// or the extension's own pages)
    if (details.frameId !== 0 || !/^https?:/.test(details.url)) return;
    checkPage(details.tabId, details.url).catch((e) => console.error("check failed", e));
});

chrome.tabs.onRemoved.addListener((tabId) => {
    chrome.storage.session.remove([`tab:${tabId}`, `blocked:${tabId}`, `allow:${tabId}`]);
});

// What the screens ask: the popup for its tab, the warning page for the page it replaced
async function answer(message, sender) {
    if (message.type === "popup:get") {
        const { [`tab:${message.tabId}`]: saved } = await chrome.storage.session.get(`tab:${message.tabId}`);
        return saved?.model ?? { status: "unsupported" };
    }
    const tabId = sender.tab?.id;
    if (message.type === "warning:get") {
        const { [`blocked:${tabId}`]: blocked } = await chrome.storage.session.get(`blocked:${tabId}`);
        return blocked ?? { model: {}, url: null };
    }
    if (message.type === "warning:proceed") {
        const { [`blocked:${tabId}`]: blocked } = await chrome.storage.session.get(`blocked:${tabId}`);
        if (!blocked) return false;
        await chrome.storage.session.set({ [`allow:${tabId}`]: blocked.model.host });
        await chrome.tabs.update(tabId, { url: blocked.url });
        return true;
    }
    if (message.type === "report") {
        return report(message.host, message.shownLevel, message.verdict).catch(() => false);
    }
    // The settings page asks before adding a trusted site: com.vn or github.io would trust every site under it
    if (message.type === "suffix:check") {
        const ctx = await ctxPromise;
        return splitDomain(message.host, ctx.suffixes).domain === "";
    }
    return null;
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    answer(message, sender).then(sendResponse);
    return true; // the answer comes later: keep the channel open
});

chrome.runtime.onInstalled.addListener(({ reason }) => {
    if (reason === "install") chrome.tabs.create({ url: chrome.runtime.getURL("ui/onboarding/onboarding.html") });
});
