// Builds dev/preview.html: every screen in every state, in light and dark, from dev/mocks.js
import { setLocale } from "../ui/i18n.js";
import { renderPopup } from "../ui/popup/popup.js";
import { renderWarning } from "../ui/warning/warning.js";
import { createLinkBadge, showBanner } from "../ui/banner/banner.js";
import { renderOptions } from "../ui/options/options.js";
import { renderOnboarding } from "../ui/onboarding/onboarding.js";
import { MOCKS } from "./mocks.js";

setLocale(new URLSearchParams(location.search).get("lang") ?? "vi");

const POPUP_STATES = ["safe", "suspicious", "danger", "scanning", "offline", "offline_danger", "trusted", "unsupported", "error"];
const fakeActions = {
    onReport: (verdict) => new Promise((resolve) => setTimeout(() => resolve(verdict === "confirmed_phishing"), 600)),
    onOpenSettings: () => {},
};

function section(id, title, frames, frameClass = "") {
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
            frame.className = `frame ${frameClass}`;
            build(frame, theme);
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

section("warning", "Trang cảnh báo", [
    ["danger", (frame) => {
        frame.classList.add("pf-warning-page");
        const main = document.createElement("main");
        main.className = "pf-warning";
        frame.append(main);
        renderWarning(main, MOCKS.danger, {});
    }],
    ["no reasons (logic not wired yet)", (frame) => {
        frame.classList.add("pf-warning-page");
        const main = document.createElement("main");
        main.className = "pf-warning";
        frame.append(main);
        renderWarning(main, { host: "vietcombank-xacthuc.example" }, {});
    }],
], "frame--page");

// A made-up article and feed; the banner and badges sit on top of it as they would on a real site
function fakePage(frame, theme) {
    const page = document.createElement("div");
    page.className = "fake-page";
    for (const text of ["Bài viết mẫu: Nhận quà Tết miễn phí", "Ai cũng nhận được, chỉ cần bấm vào link dưới đây và đăng nhập tài khoản ngân hàng để xác thực."]) {
        const p = document.createElement("p");
        p.textContent = text;
        page.append(p);
    }
    for (const [label, level, model] of [["nhanqua-tet2027.click/nhan-ngay", "suspicious", MOCKS.suspicious], ["vietcombank-xacthuc.example/dang-nhap", "dangerous", MOCKS.danger]]) {
        const p = document.createElement("p");
        const a = document.createElement("a");
        a.href = "#";
        a.textContent = label;
        p.append(a);
        a.after(createLinkBadge(level, model.reasons, { theme }));
        page.append(p);
    }
    frame.append(page);
    return page;
}

section("banner", "Banner và nhãn link trong trang", [
    ["suspicious", (frame, theme) => {
        const page = fakePage(frame, theme);
        showBanner(MOCKS.suspicious, { inline: true, parent: page, theme });
    }],
    ["danger", (frame, theme) => {
        const page = fakePage(frame, theme);
        showBanner(MOCKS.danger, { inline: true, parent: page, theme });
    }],
], "frame--banner");

section("options", "Cài đặt", [
    ["default", (frame) => {
        const main = document.createElement("main");
        main.className = "pf-options";
        frame.append(main);
        renderOptions(main, { features: { warning_page: true, facebook_badges: true, page_analysis: false }, trusted: [] },
            { onFeature: async () => true, onTrusted: async () => {} });
    }],
    ["trusted sites", (frame) => {
        const main = document.createElement("main");
        main.className = "pf-options";
        frame.append(main);
        renderOptions(main, { features: { warning_page: true, facebook_badges: false, page_analysis: true }, trusted: ["noibo.congty.example", "truonghoc.example"] },
            { onFeature: async () => true, onTrusted: async () => {} });
    }],
    ["load failed", (frame) => {
        const main = document.createElement("main");
        main.className = "pf-options";
        frame.append(main);
        renderOptions(main, null);
    }],
], "frame--page");

section("onboarding", "Onboarding", [0, 1, 2].map((step) => [`step ${step + 1}`, (frame) => {
    frame.classList.add("pf-onboarding-page");
    const main = document.createElement("main");
    main.className = "pf-onboarding";
    frame.append(main);
    renderOnboarding(main, { onDone: () => {} }, step);
}]), "frame--onboarding");
