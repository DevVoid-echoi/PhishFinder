// Stands in for extension/ui/popup/bridge.js during the tests (served in its place by page.route).
// It answers like the background would, slow, failing or silent, as globalThis.__PF__ says:
// { fixture, sequence: [fixture, ...], delayMs, mode: "hang" | "throw" | "undefined", reportOk, reportMode, reportDelayMs }
import { MODELS } from "/qa/fixtures/models.mjs";

const cfg = globalThis.__PF__ ?? {};
const log = (globalThis.__PF_LOG__ ??= []);
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let calls = 0;

export async function getPopupModel() {
    calls += 1;
    log.push(["getPopupModel", calls]);
    if (cfg.delayMs) await wait(cfg.delayMs);
    if (cfg.mode === "hang") return new Promise(() => {});
    if (cfg.mode === "throw") throw new Error("background failed");
    if (cfg.mode === "undefined") return undefined;
    const name = cfg.sequence ? cfg.sequence[Math.min(calls - 1, cfg.sequence.length - 1)] : cfg.fixture;
    return structuredClone(MODELS[name]);
}

export async function sendReport(model, verdict) {
    log.push(["sendReport", verdict, model?.host]);
    if (cfg.reportDelayMs) await wait(cfg.reportDelayMs);
    if (cfg.reportMode === "hang") return new Promise(() => {});
    if (cfg.reportMode === "throw") throw new Error("report failed");
    return cfg.reportOk ?? true;
}

export function openSettings() {
    log.push(["openSettings"]);
}
