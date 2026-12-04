// In-page warnings, drawn by a content script inside a closed Shadow DOM so they neither break the
// page's layout nor inherit its CSS:
// - showBanner(): a small card in the corner for a suspicious or dangerous page or link, closable
// - createLinkBadge(): a "⚠ Đáng ngờ" / "⚠ Lừa đảo" pill to put next to a link (Facebook, Messenger)
// All text goes in through textContent: hostnames and reasons come from web pages.
import { t } from "../i18n.js";
import { duckSvg } from "../components/mascot.js";
import { reasonText, topReasons } from "../model.js";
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
 *            parent: document.documentElement, theme: undefined | "light" | "dark" }
 * Returns { host, close() }.
 */
export function showBanner(model, options = {}) {
    const tone = model.level === "dangerous" ? "danger" : "suspicious";
    const hostEl = document.createElement("phishfinder-banner");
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
    const remove = () => {
        hostEl.remove();
        options.onClose?.();
    };
    close.addEventListener("click", remove);

    box.append(duck, el("p", "title", t(`banner.${tone}.title`)), close, el("p", "body", t(`banner.${tone}.body`)));
    if (model.host) box.append(el("span", "host", model.host));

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
    (options.parent ?? document.documentElement).append(hostEl);
    return { host: hostEl, close: remove };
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
