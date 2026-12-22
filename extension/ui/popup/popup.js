// The popup for the current tab: the duck in the right mood, the verdict, the risk, the main reasons,
// and two actions (details, report). renderPopup only draws; what happens on a click is decided by
// the actions passed in, so the UI never talks to the background itself.
import { t } from "../i18n.js";
import { asciiHost, hasVerdict, moodFor, statusKey, withTimeout } from "../model.js";
import { createDuck } from "../components/mascot.js";
import { Button, Card, ReasonList, RiskMeter, StatusBadge, h, replaceKeepingFocus } from "../components/ui.js";

const TONE = { safe: "safe", trusted: "safe", suspicious: "suspicious", danger: "danger" };
const REPORTABLE = new Set(["suspicious", "dangerous"]);
// Longer than the background's own 15 s limit for the server, so its answer is not cut short
const REPORT_MS = 20000;
// Resolved from this file, so the logo also shows when the popup is drawn inside another page
const LOGO = new URL("../icons/icon-32.png", import.meta.url).href;

/**
 * root: the element to fill. model: a PageModel (ui/model.js).
 * actions: { onReport(verdict) -> Promise<boolean>, onOpenSettings() }
 * verdict is "confirmed_phishing" or "false_positive", the values /v1/report accepts.
 */
export function renderPopup(root, model, actions = {}) {
    const state = { expanded: false, report: "closed" }; // report: closed | open | sending | sent | failed
    // A control that disappears (the report button when the panel opens) hands the focus to the panel
    const draw = () => replaceKeepingFocus(root, view(model, state, actions, draw), ".pf-report button");
    draw();
}

function view(model, state, actions, redraw) {
    const key = statusKey(model);
    const mood = moodFor(model);
    const verdict = hasVerdict(model);

    const header = h("header", { class: "pf-popup__header" },
        h("img", { class: "pf-popup__logo", src: LOGO, alt: "" }),
        h("span", { class: "pf-popup__name" }, t("app.name")),
        Button({ label: t("popup.settings"), variant: "ghost", onClick: () => actions.onOpenSettings?.() }));

    const badgeLevel = model.trusted ? "trusted" : model.level;
    const host = asciiHost(model.host);
    const hero = Card({
        tone: TONE[key] ?? "plain",
        class: `pf-card pf-card--${TONE[key] ?? "plain"} pf-hero`,
        children: [
            createDuck(mood, t(`duck.${mood}`), 132),
            verdict ? StatusBadge(badgeLevel) : null,
            h("h1", { class: "pf-hero__title" }, t(`status.${key}.title`)),
            h("p", { class: "pf-hero__body" }, t(`status.${key}.body`)),
            key === "danger" ? h("p", { class: "pf-hero__joke" }, t("status.danger.joke")) : null,
            key === "safe" || key === "offline" ? h("p", { class: "pf-hero__reminder" }, t("status.safe.reminder")) : null,
            host ? h("span", { class: "pf-hero__host", title: host }, host) : null,
            host !== model.host ? h("p", { class: "pf-hero__idn" }, t("host.idn")) : null,
        ],
    });

    if (!verdict) return [header, hero];

    const reasons = model.reasons ?? [];
    const details = Card({
        class: "pf-card pf-card--plain pf-popup__section",
        children: [
            RiskMeter(model.score, badgeLevel),
            h("h2", { class: "pf-popup__section-title" }, t("reasons.title")),
            ReasonList(reasons, { limit: state.expanded ? Infinity : 3, level: model.trusted ? undefined : model.level }),
            state.expanded && reasons.length > 0 ? technical(reasons) : null,
            // A warning found offline says it was a local check; the offline card above already says so
            model.status === "offline" && key !== "offline" ? h("p", { class: "pf-popup__note" }, t("status.local_only")) : null,
        ],
    });

    const actionsRow = h("div", { class: "pf-popup__actions" },
        Button({
            label: t(state.expanded ? "popup.details.hide" : "popup.details"), variant: "primary", "data-focus": "details",
            "aria-expanded": String(state.expanded),
            onClick: () => { state.expanded = !state.expanded; redraw(); },
        }),
        state.report === "closed"
            ? Button({ label: t("popup.report"), variant: "ghost", "data-focus": "report", onClick: () => { state.report = "open"; redraw(); } })
            : null);

    return [header, hero, details, actionsRow, reportPanel(model, state, actions, redraw),
        h("p", { class: "pf-popup__privacy" }, t("popup.privacy"))].filter(Boolean);
}

// Every rule with its points and the rule's own wording, for the curious
function technical(reasons) {
    return h("div", {},
        h("h2", { class: "pf-popup__section-title" }, t("reasons.technical")),
        h("ul", { class: "pf-tech" }, reasons.map((r) => h("li", {}, h("code", {}, `${r.rule} +${r.points}`), " ", r.reason ?? ""))));
}

// Asks what is wrong: "this is a scam" always; "false alarm" only when the duck warned
function reportPanel(model, state, actions, redraw) {
    if (state.report === "closed") return null;
    if (state.report === "sent" || state.report === "failed") {
        const tone = state.report === "sent" ? "safe" : "suspicious";
        return Card({ class: `pf-card pf-card--${tone} pf-report`, children: [
            h("p", { class: "pf-report__done", role: "status" }, t(state.report === "sent" ? "report.thanks" : "report.failed")),
            state.report === "failed"
                ? Button({ label: t("report.retry"), variant: "secondary", "data-focus": "report-retry",
                    onClick: () => { state.report = "open"; redraw(); } })
                : null,
        ] });
    }
    const send = (verdict) => async () => {
        state.report = "sending";
        redraw();
        const ok = await withTimeout(Promise.resolve(actions.onReport?.(verdict)), REPORT_MS).catch(() => false);
        state.report = ok ? "sent" : "failed";
        redraw();
    };
    const busy = state.report === "sending";
    return Card({
        class: "pf-card pf-card--plain pf-report",
        children: [
            h("p", { class: "pf-report__title" }, t("report.title")),
            Button({ label: t("report.phishing"), variant: "danger", disabled: busy, "data-focus": "report-phishing", onClick: send("confirmed_phishing") }),
            REPORTABLE.has(model.level) && !model.trusted
                ? Button({ label: t("report.false_positive"), variant: "secondary", disabled: busy, "data-focus": "report-false-positive", onClick: send("false_positive") })
                : null,
            Button({ label: t("report.cancel"), variant: "ghost", disabled: busy, "data-focus": "report-cancel", onClick: () => { state.report = "closed"; redraw(); } }),
        ],
    });
}
