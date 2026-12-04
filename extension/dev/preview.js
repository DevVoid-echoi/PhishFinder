// Builds dev/preview.html: every screen in every state, in light and dark, from dev/mocks.js
import { setLocale } from "../ui/i18n.js";
import { renderPopup } from "../ui/popup/popup.js";
import { MOCKS } from "./mocks.js";

setLocale(new URLSearchParams(location.search).get("lang") ?? "vi");

const POPUP_STATES = ["safe", "suspicious", "danger", "scanning", "offline", "offline_danger", "trusted", "unsupported", "error"];
const fakeActions = {
    onReport: (verdict) => new Promise((resolve) => setTimeout(() => resolve(verdict === "confirmed_phishing"), 600)),
    onOpenSettings: () => {},
};

function section(id, title, frames) {
    const sec = document.createElement("section");
    sec.id = id;
    const h2 = document.createElement("h2");
    h2.textContent = title;
    sec.append(h2);
    for (const theme of ["light", "dark"]) {
        const row = document.createElement("div");
        row.className = `frames frames--${theme}`;
        row.dataset.theme = theme;
        for (const [label, build] of frames) {
            const figure = document.createElement("figure");
            const caption = document.createElement("figcaption");
            caption.textContent = label;
            const frame = document.createElement("div");
            frame.className = "frame";
            build(frame);
            figure.append(frame, caption);
            row.append(figure);
        }
        sec.append(row);
    }
    document.getElementById("screens").append(sec);
    const link = document.createElement("a");
    link.href = `#${id}`;
    link.textContent = title;
    document.getElementById("toc").append(link);
}

section("popup", "Popup", POPUP_STATES.map((name) => [name, (frame) => {
    const main = document.createElement("main");
    main.className = "pf-popup";
    frame.append(main);
    renderPopup(main, MOCKS[name], fakeActions);
}]));
