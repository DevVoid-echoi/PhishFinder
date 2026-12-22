// Settings: feature switches, the trusted sites list, and a short "about".
// renderOptions only draws and reports changes; storing them is the bridge's job.
import { t } from "../i18n.js";
import { createDuck } from "../components/mascot.js";
import { Button, Card, h } from "../components/ui.js";

export const FEATURES = ["warning_page", "facebook_badges", "page_analysis"];
const GITHUB = "https://github.com/DevVoid-echoi/PhishFinder";
// A hostname as the server accepts it (lowercase letters, digits, hyphens, at least one dot)
const HOST_RE = /^(?=.{1,253}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9-]{2,63}$/;

// "https://Shop.Example.com/a" -> "shop.example.com"; null when it is not a hostname
export function cleanHost(input) {
    let host = input.trim().toLowerCase();
    host = host.replace(/^[a-z][a-z0-9+.-]*:\/\//, "").split(/[/?#]/)[0].replace(/:\d+$/, "").replace(/\.$/, "");
    return HOST_RE.test(host) ? host : null;
}

/**
 * settings: { features: { warning_page, facebook_badges, page_analysis }, trusted: [host, ...] }, or
 * null when they could not be read (the page then shows an error).
 * actions: { onFeature(name, on) -> Promise<boolean> (false: refused, e.g. permission denied),
 *            onTrusted(list) -> Promise<void>,
 *            isPublicSuffix(host) -> Promise<boolean> (true for com.vn, gov.vn, github.io...: trusting
 *            one would trust every site under it, so it is refused) }
 */
export function renderOptions(root, settings, actions = {}) {
    if (!settings) {
        root.replaceChildren(header(null), Card({ tone: "suspicious", children: [
            createDuck("offline", t("duck.offline"), 120), h("p", {}, t("options.load_failed")),
        ] }));
        return;
    }
    const state = { features: { ...settings.features }, trusted: [...(settings.trusted ?? [])], error: null, draft: "" };
    const saved = h("span", { class: "pf-options__saved", role: "status" }, t("options.saved"));
    let timer;
    const flash = () => {
        saved.classList.add("is-visible");
        clearTimeout(timer);
        timer = setTimeout(() => saved.classList.remove("is-visible"), 1600);
    };
    const draw = () => root.replaceChildren(header(saved), features(state, actions, flash, draw),
        trusted(state, actions, flash, draw), about());
    draw();
}

function header(saved) {
    return h("header", { class: "pf-options__header" },
        createDuck("safe", t("duck.safe"), 72),
        h("div", {}, h("h1", { class: "pf-options__title" }, t("options.title")),
            h("p", { class: "pf-options__tagline" }, t("app.tagline"))),
        saved);
}

function features(state, actions, flash, redraw) {
    const rows = FEATURES.map((name) => {
        const id = `pf-feature-${name}`;
        const input = h("input", { type: "checkbox", id, role: "switch", "aria-describedby": `${id}-body` });
        input.checked = Boolean(state.features[name]);
        input.addEventListener("change", async () => {
            const wanted = input.checked;
            const ok = await Promise.resolve(actions.onFeature?.(name, wanted) ?? true).catch(() => false);
            state.features[name] = ok ? wanted : !wanted;
            if (ok) flash();
            redraw();
        });
        return h("div", { class: "pf-switch-row" },
            h("label", { class: "pf-switch-row__title", for: id }, t(`options.feature.${name}.title`)),
            h("span", { class: "pf-switch" }, input, h("span", { class: "pf-switch__track" })),
            h("p", { class: "pf-switch-row__body", id: `${id}-body` }, t(`options.feature.${name}.body`)));
    });
    return Card({ children: [h("h2", {}, t("options.features")), ...rows] });
}

function trusted(state, actions, flash, redraw) {
    const input = h("input", {
        class: "pf-input", type: "text", inputmode: "url", autocomplete: "off", spellcheck: "false",
        placeholder: t("options.trusted.placeholder"), "aria-label": t("options.trusted"),
        "aria-invalid": state.error ? "true" : "false", "aria-describedby": state.error ? "pf-trusted-error" : null,
    });
    input.value = state.draft;
    input.addEventListener("input", () => { state.draft = input.value; });
    const save = async (list) => {
        state.trusted = list;
        await Promise.resolve(actions.onTrusted?.(list)).catch(() => {});
        flash();
        redraw();
    };
    const form = h("form", { class: "pf-trusted__form", novalidate: true }, input,
        Button({ label: t("options.trusted.add"), variant: "primary", type: "submit" }));
    form.addEventListener("submit", async (event) => {
        event.preventDefault();
        const host = cleanHost(state.draft);
        if (!host) {
            state.error = { key: "options.trusted.invalid" };
            return redraw();
        }
        if (await Promise.resolve(actions.isPublicSuffix?.(host)).catch(() => false)) {
            state.error = { key: "options.trusted.suffix", params: { host } };
            return redraw();
        }
        state.error = null;
        state.draft = "";
        save([...new Set([...state.trusted, host])].sort());
    });

    const list = state.trusted.length === 0
        ? h("p", { class: "pf-options__muted pf-trusted__empty" }, t("options.trusted.empty"))
        : h("ul", { class: "pf-trusted__list" }, state.trusted.map((host) => h("li", { class: "pf-trusted__item" },
            host,
            Button({ label: "×", variant: "ghost", "aria-label": t("options.trusted.remove", { host }),
                onClick: () => save(state.trusted.filter((x) => x !== host)) }))));

    return Card({ children: [
        h("h2", {}, t("options.trusted")),
        h("p", { class: "pf-options__muted" }, t("options.trusted.body")),
        form,
        state.error ? h("p", { class: "pf-trusted__error", id: "pf-trusted-error" }, t(state.error.key, state.error.params)) : null,
        list,
    ] });
}

function about() {
    return Card({ tone: "duck", class: "pf-card pf-card--duck pf-options__about", children: [
        h("h2", {}, t("options.about")),
        h("p", {}, t("options.about.body")),
        h("a", { href: GITHUB, target: "_blank", rel: "noopener noreferrer" }, t("options.about.github")),
    ] });
}
