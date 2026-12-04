// Settings page entry point
import { detectLocale, setLocale } from "../i18n.js";
import { loadSettings, setFeature, setTrusted } from "./bridge.js";
import { renderOptions } from "./options.js";

setLocale(detectLocale());
const root = document.getElementById("app");
loadSettings()
    .catch(() => null)
    .then((settings) => renderOptions(root, settings, { onFeature: setFeature, onTrusted: setTrusted }));
