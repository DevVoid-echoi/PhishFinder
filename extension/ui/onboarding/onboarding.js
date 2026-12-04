// First-run welcome: the duck introduces itself in three steps (who it is, what it does, how to ask it)
import { t } from "../i18n.js";
import { createDuck } from "../components/mascot.js";
import { Button, Card, h } from "../components/ui.js";

const STEPS = [
    { mood: "scanning" },
    { mood: "danger" },
    { mood: "safe" },
];

/** actions: { onDone() } (close the tab or open the settings); step starts at 0 */
export function renderOnboarding(root, actions = {}, step = 0) {
    const state = { step };
    const draw = () => {
        root.replaceChildren(view(state, actions, draw));
        root.querySelector(".pf-onboarding__title")?.focus({ preventScroll: true });
    };
    draw();
}

function view(state, actions, redraw) {
    const n = state.step + 1;
    const last = n === STEPS.length;
    const go = (delta) => () => { state.step += delta; redraw(); };
    const dots = h("div", { class: "pf-onboarding__dots", "aria-hidden": "true" },
        STEPS.map((_, i) => h("span", { class: `pf-onboarding__dot${i === state.step ? " is-current" : ""}` })));
    const nav = h("div", { class: "pf-onboarding__nav" },
        state.step > 0 ? Button({ label: t("onboarding.back"), variant: "secondary", onClick: go(-1) }) : null,
        Button({ label: t(last ? "onboarding.done" : "onboarding.next"), variant: "primary",
            onClick: last ? () => actions.onDone?.() : go(1) }));
    return Card({ class: "pf-card pf-card--plain pf-onboarding__card", children: [
        h("p", { class: "pf-onboarding__step" }, t("onboarding.step", { n, total: STEPS.length })),
        createDuck(STEPS[state.step].mood, t(`duck.${STEPS[state.step].mood}`), 180),
        h("h1", { class: "pf-onboarding__title", tabindex: "-1" }, t(`onboarding.${n}.title`)),
        h("p", { class: "pf-onboarding__body" }, t(`onboarding.${n}.body`)),
        dots,
        nav,
        last ? null : Button({ label: t("onboarding.skip"), variant: "ghost", class: "pf-button pf-button--ghost pf-onboarding__skip",
            onClick: () => actions.onDone?.() }),
    ] });
}
