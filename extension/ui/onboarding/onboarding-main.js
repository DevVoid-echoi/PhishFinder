// Onboarding entry point. The extension logic opens ui/onboarding/onboarding.html once, when the
// extension is installed (chrome.runtime.onInstalled with reason "install").
import { detectLocale, setLocale, t } from "../i18n.js";
import { renderOnboarding } from "./onboarding.js";

setLocale(detectLocale());
document.title = t("title.onboarding");
renderOnboarding(document.getElementById("app"), {
    onDone: () => window.close(),
});
