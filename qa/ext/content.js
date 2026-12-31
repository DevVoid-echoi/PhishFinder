// Content script of the QA build only. It shows the real banner in an isolated world, as the future
// content script will, on the local host pages (qa/pages), so the tests can check what a page can do
// to it. ?pf=<fixture> shows it at once; a page message { type: "pf-show", fixture } shows another.
import { showBanner } from "../../extension/ui/banner/banner.js";
import { MODELS } from "../fixtures/models.mjs";

const show = (name) => showBanner(MODELS[name] ?? MODELS.danger);
const first = new URLSearchParams(location.search).get("pf");
if (first) show(first);
window.addEventListener("message", (event) => {
    if (event.source === window && event.data?.type === "pf-show") show(event.data.fixture);
});
