// Settings page entry point
import { detectLocale, setLocale, t } from "../i18n.js";
import * as bridge from "./bridge.js";
import { renderOptions } from "./options.js";

setLocale(detectLocale());
document.title = t("options.title");
const root = document.getElementById("app");
bridge.loadSettings()
    .catch(() => null)
    .then((settings) => renderOptions(root, settings, {
        onFeature: bridge.setFeature,
        onTrusted: bridge.setTrusted,
        // Used as soon as the bridge exports it; until then only the hostname format is checked
        isPublicSuffix: bridge.isPublicSuffix,
    }));
