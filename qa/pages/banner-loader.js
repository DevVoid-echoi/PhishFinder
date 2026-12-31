// Loaded by the host pages in this folder. It runs in the page itself (the main world), so tests can
// call window.__pfShow(fixture, options) after measuring the page; the isolation tests use the content
// script of the QA build instead (qa/ext/content.js), which runs in an isolated world like the real one.
// ?open=1 turns the closed shadow roots into open ones, only so that Playwright can click inside the
// banner; the isolation tests never use it.
if (new URLSearchParams(location.search).get("open") === "1") {
    const attach = Element.prototype.attachShadow;
    Element.prototype.attachShadow = function (init) { return attach.call(this, { ...init, mode: "open" }); };
}
const { showBanner, createLinkBadge } = await import("/extension/ui/banner/banner.js");
const { MODELS } = await import("/qa/fixtures/models.mjs");

window.__pfShow = (name, options = {}) => {
    const handle = showBanner(MODELS[name], options);
    window.__pfLast = handle;
    return true;
};
window.__pfBadge = (selector, level, name) => {
    document.querySelector(selector).after(createLinkBadge(level, MODELS[name]?.reasons ?? []));
    return true;
};
window.__pfReady = true;
