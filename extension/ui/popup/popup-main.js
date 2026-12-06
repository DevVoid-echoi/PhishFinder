// Popup entry point: shows the scanning duck at once, then the result for the current tab. While the
// server is still being asked the result says "scanning", so the popup asks again every second.
import { detectLocale, setLocale } from "../i18n.js";
import { getPopupModel, openSettings, sendReport } from "./bridge.js";
import { renderPopup } from "./popup.js";

const RETRY_MS = 1000;
const MAX_TRIES = 15;

setLocale(detectLocale());
const root = document.getElementById("app");
let current = { status: "scanning" };
const actions = {
    onReport: (verdict) => sendReport(current, verdict),
    onOpenSettings: openSettings,
};

async function load(tries = 0) {
    try {
        current = (await getPopupModel()) ?? { status: "error" };
    } catch {
        current = { status: "error" };
    }
    if (current.status === "scanning" && tries < MAX_TRIES) {
        renderPopup(root, current, actions);
        setTimeout(() => load(tries + 1), RETRY_MS);
        return;
    }
    if (current.status === "scanning") current = { ...current, status: "error" };
    renderPopup(root, current, actions);
}

renderPopup(root, current, actions);
load();
