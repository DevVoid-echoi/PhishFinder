// Reusable UI pieces: Button, Card, StatusBadge, RiskMeter, ReasonList.
// Text always goes in through textContent, so a hostname or reason from a web page cannot inject HTML.
import { t } from "../i18n.js";
import { reasonText, topReasons } from "../model.js";

// h("p", { class: "x", onclick: fn }, "text", child): a small element builder
export function h(tag, attrs = {}, ...children) {
    const el = document.createElement(tag);
    for (const [name, value] of Object.entries(attrs)) {
        if (value === undefined || value === null || value === false) continue;
        if (name.startsWith("on") && typeof value === "function") el.addEventListener(name.slice(2), value);
        else if (name === "class") el.className = value;
        else el.setAttribute(name, value === true ? "" : String(value));
    }
    for (const child of children.flat()) {
        if (child === undefined || child === null || child === false) continue;
        el.append(child instanceof Node ? child : document.createTextNode(String(child)));
    }
    return el;
}

// variant: "primary" (one per screen), "secondary", "ghost" (text only), "danger"
export function Button({ label, variant = "secondary", onClick, type = "button", ...attrs }) {
    return h("button", { type, class: `pf-button pf-button--${variant}`, onclick: onClick, ...attrs }, label);
}

export function Card({ tone = "plain", children = [], ...attrs }) {
    return h("section", { class: `pf-card pf-card--${tone}`, ...attrs }, ...children);
}

const LEVEL_TONE = { likely_safe: "safe", suspicious: "suspicious", dangerous: "danger", trusted: "safe" };

// Nothing for a level the UI does not know: a raw "level.xyz" key must never reach the screen
export function StatusBadge(level) {
    if (!(level in LEVEL_TONE)) return null;
    return h("span", { class: `pf-badge pf-badge--${LEVEL_TONE[level]}` }, t(`level.${level}`));
}

// A bar from 0 to 100 in the colour of the verdict, with the number next to it
export function RiskMeter(score, level) {
    const clamped = Math.max(0, Math.min(100, Math.round(score)));
    const fill = h("span", { class: "pf-meter__fill" });
    fill.style.width = `${clamped}%`;
    return h("div", { class: `pf-meter pf-meter--${LEVEL_TONE[level] ?? "plain"}` },
        h("div", { class: "pf-meter__head" },
            h("span", { class: "pf-meter__label", id: "pf-meter-label" }, t("risk.label")),
            h("span", { class: "pf-meter__value" }, t("risk.value", { score: clamped }))),
        h("div", {
            class: "pf-meter__track", role: "meter", "aria-valuemin": 0, "aria-valuemax": 100,
            "aria-valuenow": clamped, "aria-labelledby": "pf-meter-label",
        }, fill));
}

// The strongest reasons in plain words; limit=Infinity shows all of them
export function ReasonList(reasons = [], { limit = 3 } = {}) {
    if (reasons.length === 0) return h("p", { class: "pf-reasons__none" }, t("reasons.none"));
    const shown = topReasons(reasons, limit);
    const list = h("ul", { class: "pf-reasons" },
        shown.map((r) => h("li", { class: `pf-reasons__item pf-reasons__item--${r.points >= 30 ? "strong" : "weak"}` }, reasonText(r))));
    const hidden = reasons.length - shown.length;
    if (hidden > 0) list.append(h("li", { class: "pf-reasons__more" }, t("reasons.more", { count: hidden })));
    return list;
}
