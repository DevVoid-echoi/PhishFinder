// Styles of the in-page banner and link badges. They live in a closed Shadow DOM on someone else's
// page, so they carry their own copy of the tokens they need: the page's CSS cannot reach them and
// tokens.css cannot be loaded there without exposing the extension's files to every website.
// Nunito is not available on web pages, so the system's rounded font is used.

// Copies of the tokens.css values the banner needs, by tokens.css name; test/ui.test.js checks that
// they still match. stop, duck and font are the same in both themes.
export const BANNER_TOKENS = {
    light: {
        text: "#3D3A4B", "text-muted": "#6B6779", surface: "#FFFFFF", border: "#ECE6D6", suspicious: "#FFCBA4",
        "suspicious-ink": "#8F4210", danger: "#FF9AA2", "danger-ink": "#7E1626", focus: "#1B5E7A",
    },
    dark: {
        text: "#EDEAF5", "text-muted": "#B4AEC6", surface: "#2A2737", border: "#3A3648", suspicious: "#4A3224",
        "suspicious-ink": "#FFCBA4", danger: "#4D2229", "danger-ink": "#FFB3B9", focus: "#A8D8EA",
    },
};
const vars = (theme) => Object.entries(BANNER_TOKENS[theme]).map(([name, value]) => `--pf-${name}: ${value};`).join(" ");

const TOKENS = `
/* !important rules inside a shadow tree win over the page's, even the page's own !important: the
   page cannot hide the host or pass its fonts down to the banner */
:host {
    all: initial !important; display: block !important; visibility: visible !important; opacity: 1 !important;
    ${vars("light")}
    --pf-stop: #C73744; --pf-on-stop: #FFFFFF; --pf-duck: #FFD966;
    --pf-font: ui-rounded, "SF Pro Rounded", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
}
@media (prefers-color-scheme: dark) {
    :host { ${vars("dark")} }
}
:host([data-theme="light"]) { ${vars("light")} }
:host([data-theme="dark"]) { ${vars("dark")} }
/* Shown as a popover: the top layer is drawn above every z-index and modal dialog, and is placed
   against the screen even when the page transforms its <html> */
:host([popover]) {
    position: fixed !important; inset: auto 16px 16px auto !important; margin: 0 !important; padding: 0 !important;
    width: min(360px, calc(100vw - 32px)) !important; height: auto !important; max-width: none !important; max-height: none !important;
    border: 0 !important; background: transparent !important; overflow: visible !important;
    transform: none !important; filter: none !important; clip-path: none !important;
}
*, *::before, *::after { box-sizing: border-box; }
/* The host reset everything to its initial value: set the inherited text properties again */
.banner, .badge {
    font-family: var(--pf-font); font-style: normal; font-weight: 400; line-height: 1.45; letter-spacing: normal;
    word-spacing: normal; text-align: left; text-transform: none; text-indent: 0; text-shadow: none; white-space: normal;
}
button:focus-visible { outline: 3px solid var(--pf-focus); outline-offset: 2px; }
`;

export const BANNER_CSS = `${TOKENS}
.banner {
    position: relative; width: 100%; padding: 14px 14px 12px; border-radius: 18px;
    background: var(--pf-surface); color: var(--pf-text); font-size: 14px;
    box-shadow: 0 10px 30px rgba(61, 58, 75, .22), 0 0 0 1px var(--pf-border);
    display: grid; grid-template-columns: 56px 1fr auto; gap: 4px 12px; align-items: start;
    animation: pf-in 260ms cubic-bezier(.34, 1.56, .64, 1);
}
.banner--inline { animation: none; }
.banner--suspicious { border-top: 6px solid var(--pf-suspicious); }
.banner--danger { border-top: 6px solid var(--pf-stop); }
.duck { grid-row: span 3; width: 56px; height: 53px; }
.duck svg { width: 100%; height: 100%; display: block; }
.title { margin: 0; font-size: 15px; font-weight: 800; }
.banner--suspicious .title { color: var(--pf-suspicious-ink); }
.banner--danger .title { color: var(--pf-danger-ink); }
.body { margin: 0; grid-column: 2 / 4; }
.host { grid-column: 2 / 4; font-weight: 700; font-size: 13px; color: var(--pf-text-muted); overflow-wrap: anywhere; }
.idn { grid-column: 2 / 4; font-size: 12px; color: var(--pf-text-muted); }
.close {
    grid-row: 1; grid-column: 3; width: 32px; height: 32px; border: 0; border-radius: 10px; cursor: pointer;
    background: transparent; color: var(--pf-text-muted); font: 700 18px/1 var(--pf-font);
}
.close:hover { background: rgba(127, 127, 127, .15); color: var(--pf-text); }
.why {
    grid-column: 2 / 4; justify-self: start; border: 0; background: none; padding: 2px 0; cursor: pointer;
    color: var(--pf-text); font: 700 13px var(--pf-font); text-decoration: underline; text-underline-offset: 3px;
}
.reasons { grid-column: 1 / 4; margin: 6px 0 0; padding: 10px 12px 10px 28px; border-radius: 12px; background: rgba(127, 127, 127, .08); font-size: 13px; }
.reasons li + li { margin-top: 4px; }
@keyframes pf-in { from { transform: translateY(16px) scale(.96); opacity: 0; } to { transform: none; opacity: 1; } }
@media (prefers-reduced-motion: reduce) { .banner { animation: none; } }
`;

export const BADGE_CSS = `${TOKENS}
.badge {
    display: inline-flex; align-items: center; margin: 0 4px; padding: 1px 8px; border-radius: 999px;
    font: 800 12px/1.6 var(--pf-font) !important; white-space: nowrap; vertical-align: middle; cursor: help; border: 0;
}
.badge--suspicious { background: var(--pf-suspicious); color: var(--pf-suspicious-ink); }
.badge--dangerous { background: var(--pf-stop); color: var(--pf-on-stop); }
`;
