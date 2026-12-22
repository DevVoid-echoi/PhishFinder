// The warning page shown instead of a dangerous page: a plain, serious message first, the reasons,
// one main button back to safety, and a small link to continue anyway (asked twice).
import { t } from "../i18n.js";
import { createDuck } from "../components/mascot.js";
import { Button, Card, ReasonList, h, replaceKeepingFocus } from "../components/ui.js";
import { asciiHost } from "../model.js";

/**
 * model: a PageModel (ui/model.js) for the blocked page; only host and reasons are needed.
 * actions: { onBack(), onProceed() }
 * Returns { update(model) }: the page can be drawn before the reasons arrive, then filled in.
 */
export function renderWarning(root, model = {}, actions = {}) {
    const state = { confirming: false };
    // When "continue anyway" turns into the question, the focus moves to the question (not to the
    // button that opens the page, so a second Enter cannot open it)
    const draw = () => replaceKeepingFocus(root, view(model, state, actions, draw), ".pf-warning__question");
    draw();
    // Keyboard users start on "go back"; preventScroll keeps the page (or a preview) where it is
    root.querySelector(".pf-button--primary")?.focus({ preventScroll: true });
    return {
        update(next = {}) {
            model = next;
            draw();
        },
    };
}

function view(model, state, actions, redraw) {
    const reasons = model.reasons ?? [];
    const host = asciiHost(model.host);
    const proceed = state.confirming
        ? Card({ class: "pf-card pf-card--plain pf-warning__confirm", children: [
            h("p", { class: "pf-warning__question", tabindex: "-1" }, t("warning.proceed.confirm")),
            Button({ label: t("warning.proceed.yes"), variant: "secondary", "data-focus": "proceed-yes", onClick: () => actions.onProceed?.() }),
        ] })
        : Button({ label: t("warning.proceed"), variant: "ghost", "data-focus": "proceed", onClick: () => { state.confirming = true; redraw(); } });

    return [
        createDuck("danger", t("duck.danger"), 200),
        h("h1", { class: "pf-warning__title" }, t("warning.title")),
        h("p", { class: "pf-warning__lead" }, t("warning.lead")),
        host ? h("div", { class: "pf-warning__site" },
            h("span", { class: "pf-warning__site-label" }, t("warning.site")),
            h("span", { class: "pf-warning__host" }, host),
            host !== model.host ? h("span", { class: "pf-warning__idn" }, t("host.idn")) : null) : null,
        reasons.length > 0 ? Card({ class: "pf-card pf-card--plain pf-warning__card", children: [
            h("h2", { class: "pf-warning__card-title" }, t("reasons.title")),
            ReasonList(reasons, { limit: 4 }),
        ] }) : null,
        h("div", { class: "pf-warning__actions" },
            Button({ label: t("warning.back"), variant: "primary", "data-focus": "back", onClick: () => actions.onBack?.() }),
            proceed),
        h("p", { class: "pf-warning__help" }, t("warning.help")),
        h("p", { class: "pf-warning__joke" }, t("warning.joke")),
    ].filter(Boolean);
}
