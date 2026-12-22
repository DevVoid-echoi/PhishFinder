// Popup entry point: shows the scanning duck at once, then the result for the current tab. While the
// server is still being asked the result says "scanning", so the popup asks again every second. No
// answer within a few seconds shows the error state instead of a duck fishing for ever.
import { detectLocale, setLocale, t } from "../i18n.js";
import { statusKey, withTimeout } from "../model.js";
import { getPopupModel, openSettings, sendReport } from "./bridge.js";
import { renderPopup } from "./popup.js";

const RETRY_MS = 1000;
const MAX_TRIES = 15;
// The background answers from its own storage at once; past this it is not coming
const ANSWER_MS = 5000;

setLocale(detectLocale());
const root = document.getElementById("app");
let current = { status: "scanning" };
const actions = {
    onReport: (verdict) => sendReport(current, verdict),
    onOpenSettings: openSettings,
};

// Screen readers hear the verdict once, when it changes, not the whole popup at every redraw
const announcer = document.getElementById("pf-announce");
let announced = "";
function announce(model) {
    const text = t(`status.${statusKey(model)}.title`);
    if (!announcer || text === announced) return;
    announced = text;
    announcer.textContent = text;
}

async function load(tries = 0) {
    try {
        current = (await withTimeout(getPopupModel(), ANSWER_MS)) ?? { status: "error" };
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
    announce(current);
}

renderPopup(root, current, actions);
load();
