// In-page warnings, drawn by a content script inside a closed Shadow DOM so they neither break the
// page's layout nor inherit its CSS:
// - showBanner(): a small card in the corner for a suspicious or dangerous page or link, closable
// - createLinkBadge(): a "⚠ Đáng ngờ" / "⚠ Lừa đảo" pill to put next to a link (Facebook, Messenger)
// All text goes in through textContent: hostnames and reasons come from web pages.
import { t } from "../i18n.js";
import { duckSvg } from "../components/mascot.js";
import { asciiHost, reasonText, topReasons } from "../model.js";
import { BADGE_CSS, BANNER_CSS } from "./banner-styles.js";

function sheet(css) {
    const s = new CSSStyleSheet();
    s.replaceSync(css);
    return s;
}

function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
}

/**
 * model: a PageModel (ui/model.js) with level "suspicious" or "dangerous".
 * options: { onClose(), inline: false (true: in the page flow instead of fixed, for previews),
 *            parent: document.documentElement, theme: undefined | "light" | "dark",
 *            about: "page" (the page being shown) | "link" (a link the user is about to open) }
 * Returns { host, close() }. A page has at most one banner (previews with inline: true aside): a new
 * one replaces the previous, whose onClose is not called since the user did not close it.
 */
let shown = null;
// The observer that keeps each banner on top, stopped as soon as the banner goes away
const watchers = new WeakMap();

function takeDown(hostEl) {
    hostEl.dataset.closed = "1";
    watchers.get(hostEl)?.disconnect();
    hostEl.remove();
}

export function showBanner(model, options = {}) {
    if (shown && !options.inline) takeDown(shown);
    const tone = model.level === "dangerous" ? "danger" : "suspicious";
    const hostEl = document.createElement("phishfinder-banner");
    if (!options.inline) shown = hostEl;
    if (options.theme) hostEl.dataset.theme = options.theme;
    const root = hostEl.attachShadow({ mode: "closed" });
    root.adoptedStyleSheets = [sheet(BANNER_CSS)];

    const box = el("section", `banner banner--${tone}${options.inline ? " banner--inline" : ""}`);
    box.setAttribute("role", tone === "danger" ? "alert" : "status");

    // Our own static drawing, parsed with a template; never page content
    const duck = el("div", "duck");
    const template = document.createElement("template");
    template.innerHTML = duckSvg(tone === "danger" ? "danger" : "suspicious").trim();
    const svg = template.content.firstElementChild;
    svg.setAttribute("aria-hidden", "true");
    duck.append(svg);

    const close = el("button", "close", "×");
    close.type = "button";
    close.setAttribute("aria-label", t("banner.close"));
    // Where the keyboard was before the banner, to go back there when Esc closes it
    const before = document.activeElement;
    const remove = () => {
        const hadFocus = document.activeElement === hostEl;
        takeDown(hostEl);
        if (shown === hostEl) shown = null;
        if (hadFocus && before?.isConnected && before !== document.body) before.focus?.({ preventScroll: true });
        options.onClose?.();
    };
    close.addEventListener("click", remove);
    box.addEventListener("keydown", (event) => {
        if (event.key !== "Escape") return;
        event.stopPropagation();
        remove();
    });

    const about = options.about === "link" ? "link" : "page";
    box.append(duck, el("p", "title", t(`banner.${about}.${tone}.title`)), close, el("p", "body", t(`banner.${tone}.body`)));
    const host = asciiHost(model.host);
    if (host) box.append(el("span", "host", host));
    if (host !== model.host) box.append(el("span", "idn", t("host.idn")));

    const reasons = model.reasons ?? [];
    if (reasons.length > 0) {
        const why = el("button", "why", t("banner.why"));
        why.type = "button";
        why.setAttribute("aria-expanded", "false");
        const list = el("ul", "reasons");
        list.hidden = true;
        for (const r of topReasons(reasons, 3)) list.append(el("li", "", reasonText(r)));
        why.addEventListener("click", () => {
            list.hidden = !list.hidden;
            why.setAttribute("aria-expanded", String(!list.hidden));
        });
        box.append(why, list);
    }

    root.append(box);
    const parent = options.parent ?? document.documentElement;
    parent.append(hostEl);
    if (!options.inline) keepOnTop(hostEl, parent);
    return { host: hostEl, close: remove };
}

// The page shares its DOM with the content script, so a page that works hard enough can always remove
// the banner; this stops the usual ways. The banner goes into the top layer (above every z-index and
// any dialog opened before it), comes back on top when the page opens a dialog later, and is put back
// a few times when the page takes it out (not when it only moves into or out of a dialog). A dangerous page never relies on it: it is sent to the
// warning page before it loads.
const MAX_RESTORES = 5;

function keepOnTop(hostEl, parent) {
    hostEl.popover = "manual";
    let home = parent;
    const raise = () => {
        if (!hostEl.isConnected) return;
        // Everything outside an open modal dialog is inert (it shows but cannot be clicked), so the
        // banner moves into the dialog while it is open, and back when it closes
        const modal = document.querySelector("dialog:modal");
        const target = modal ?? home;
        if (hostEl.parentNode !== target && target.isConnected) target.append(hostEl);
        if (hostEl.matches(":popover-open")) hostEl.hidePopover();
        hostEl.showPopover();
    };
    raise();
    let restores = 0;
    const observer = new MutationObserver((records) => {
        if (hostEl.dataset.closed) return observer.disconnect();
        if (!hostEl.isConnected) {
            if (restores++ >= MAX_RESTORES) return observer.disconnect();
            // Another spot each time, so a page watching one element does not catch it again at once
            const spots = [parent, document.body, document.documentElement].filter(Boolean);
            home = spots[restores % spots.length];
            home.append(hostEl);
        }
        if (!hostEl.isConnected) return;
        // A dialog or popover the page opened after the banner is drawn above it: raise it again
        if (!hostEl.matches(":popover-open") || records.some((r) => r.type === "attributes" && r.target !== hostEl)) raise();
    });
    observer.observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ["open", "popover"] });
    watchers.set(hostEl, observer);
}

/**
 * level: "suspicious" or "dangerous". Returns an element to insert after the link, for example
 * link.after(createLinkBadge("dangerous", reasons)). The reasons show as a tooltip.
 */
export function createLinkBadge(level, reasons = [], { theme } = {}) {
    const hostEl = document.createElement("phishfinder-badge");
    if (theme) hostEl.dataset.theme = theme;
    const root = hostEl.attachShadow({ mode: "closed" });
    root.adoptedStyleSheets = [sheet(BADGE_CSS)];
    const badge = el("span", `badge badge--${level === "dangerous" ? "dangerous" : "suspicious"}`, t(`badge.${level}`));
    const tip = topReasons(reasons, 3).map(reasonText).join(" · ");
    if (tip) badge.title = tip;
    badge.setAttribute("role", "note");
    root.append(badge);
    return hostEl;
}
