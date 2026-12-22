// Warning page entry point. The warning shows at once, so a background that is slow or never answers
// cannot leave a blank page; the host (from ?host= when given) and the reasons are filled in when the
// background answers.
import { detectLocale, setLocale, t } from "../i18n.js";
import { getWarningModel, goBack, proceed } from "./bridge.js";
import { renderWarning } from "./warning.js";

setLocale(detectLocale());
document.title = t("title.warning");
const host = new URLSearchParams(location.search).get("host") ?? undefined;
let blockedUrl = null;
const page = renderWarning(document.getElementById("app"), { host },
    { onBack: goBack, onProceed: () => proceed(blockedUrl) });
getWarningModel()
    .then((answer) => {
        if (!answer?.model) return;
        blockedUrl = answer.url;
        page.update({ host, ...answer.model });
    })
    .catch(() => {});
