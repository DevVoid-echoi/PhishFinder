// Popup entry point: shows the scanning duck at once, then the result for the current tab
import { detectLocale, setLocale } from "../i18n.js";
import { getPopupModel, openSettings, sendReport } from "./bridge.js";
import { renderPopup } from "./popup.js";

setLocale(detectLocale());
const root = document.getElementById("app");
let current = { status: "scanning" };
const actions = {
    onReport: (verdict) => sendReport(current, verdict),
    onOpenSettings: openSettings,
};

renderPopup(root, current, actions);
getPopupModel()
    .then((model) => { current = model; })
    .catch(() => { current = { status: "error" }; })
    .finally(() => renderPopup(root, current, actions));
