// Stands in for extension/ui/warning/bridge.js during the tests. getWarningModel() returns a fixture;
// goBack() is the real one (imported with a query so that the route does not replace it too).
import { MODELS } from "/qa/fixtures/models.mjs";
export { goBack } from "/extension/ui/warning/bridge.js?real";

const cfg = globalThis.__PF__ ?? {};
const log = (globalThis.__PF_LOG__ ??= []);

export async function getWarningModel() {
    log.push(["getWarningModel"]);
    if (cfg.mode === "throw") throw new Error("background failed");
    if (cfg.mode === "hang") return new Promise(() => {});
    return { model: structuredClone(MODELS[cfg.fixture ?? "danger"]), url: "http://blocked.example/login" };
}

export async function proceed(url) {
    log.push(["proceed", url]);
}
