// Warning page entry point
import { detectLocale, setLocale } from "../i18n.js";
import { getWarningModel, goBack, proceed } from "./bridge.js";
import { renderWarning } from "./warning.js";

setLocale(detectLocale());
const root = document.getElementById("app");
getWarningModel()
    .catch(() => ({ model: {}, url: null }))
    .then(({ model, url }) => renderWarning(root, model, { onBack: goBack, onProceed: () => proceed(url) }));
