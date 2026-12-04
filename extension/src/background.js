// Service worker: checks every page the user opens with the rules, on this machine.
import { loadLists } from "./lists.js";
import { loadBrands } from "./lookalike.js";
import { loadSuffixList } from "./psl.js";
import { analyze } from "./scorer.js";

async function readData(path) {
    const resp = await fetch(chrome.runtime.getURL(path));
    return resp.text();
}

// Loaded each time Chrome starts the service worker (it stops it when idle)
const ctxPromise = (async () => ({
    suffixes: loadSuffixList(await readData("data/public_suffix_list.dat")),
    brands: loadBrands(await readData("data/brands.json")),
    lists: loadLists(JSON.parse(await readData("data/lists.json"))),
    model: null,
}))();

// Listeners must be registered at the top level, so that Chrome wakes the worker for them
chrome.webNavigation.onBeforeNavigate.addListener(async (details) => {
    // Main frame only, and only web pages (not chrome://, file:// or the extension's own pages)
    if (details.frameId !== 0 || !/^https?:/.test(details.url)) return;
    const result = analyze(details.url, await ctxPromise);
    console.log(result.level, result.score, result.reasons.map((r) => r.rule).join(", "));
});
