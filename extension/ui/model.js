// The data every screen shows, and how it maps to the duck's mood and to readable reasons.
//
// PageModel (what the popup, the warning page and the banner receive; built by the extension logic):
// {
//   status: "ready" | "scanning" | "offline" | "unsupported" | "error",
//   host: "vietcombank-xacthuc.com",         // hostname only
//   level: "likely_safe" | "suspicious" | "dangerous",   // from analyze() in src/scorer.js
//   score: 0-100,
//   reasons: [{ rule, points, reason, params? }],         // analyze() reasons; params is optional:
//                                                         // { brand, days, suffix } for friendlier text
//   trusted: false,                                        // the user put this host in the trusted list
//   serverChecked: true,                                   // false: only the local rules ran
// }
// "offline" means the server could not be reached; level, score and reasons then hold the local result.
import { t, has } from "./i18n.js";

const READY = new Set(["ready", "offline"]);

// Which set of texts (status.<key>.title/body) describes the model. A warning always shows, whatever
// the status says; "safe" needs a clear likely_safe verdict. A missing or unknown level (analyze()
// returns { url, error } when it finds no hostname) is an error, never a green duck.
export function statusKey(model = {}) {
    if (model.status === "scanning" || model.status === "unsupported" || model.status === "error") return model.status;
    if (model.trusted) return "trusted";
    if (model.level === "dangerous") return "danger";
    if (model.level === "suspicious") return "suspicious";
    if (model.level === "likely_safe" && READY.has(model.status)) return model.status === "offline" ? "offline" : "safe";
    return "error";
}

// The mood follows the verdict first: a dangerous page is never shown with a sleeping duck
const MOOD = { safe: "safe", trusted: "safe", danger: "danger", suspicious: "suspicious", scanning: "scanning" };
export function moodFor(model = {}) {
    return MOOD[statusKey(model)] ?? "offline";
}

// True when the model carries a verdict the screens can show (a badge, a score, reasons)
export function hasVerdict(model = {}) {
    return ["safe", "trusted", "suspicious", "danger", "offline"].includes(statusKey(model));
}

// Plain Vietnamese for a rule; uses the brand, days or suffix when the result carries them
export function reasonText(reason) {
    const params = reason.params ?? {};
    for (const name of ["brand", "days", "suffix"]) {
        const key = `reason.${reason.rule}.${name}`;
        if (params[name] !== undefined && has(key)) return t(key, params);
    }
    return has(`reason.${reason.rule}`) ? t(`reason.${reason.rule}`) : t("reason.unknown");
}

// The hostname as the browser really uses it: every non-ASCII label in its xn-- form, so a Cyrillic
// "а" cannot pass for a Latin "a". The extension's own results are already in this form.
export function asciiHost(host) {
    if (!host || !/[^\x00-\x7f]/.test(host)) return host;
    try {
        return new URL(`http://${host}`).hostname;
    } catch {
        return host;
    }
}

// The answer of promise, or a rejection after ms: a background that never answers must not leave a
// screen waiting for ever
export function withTimeout(promise, ms) {
    let timer;
    const late = new Promise((resolve, reject) => { timer = setTimeout(() => reject(new Error("timeout")), ms); });
    return Promise.race([promise, late]).finally(() => clearTimeout(timer));
}

// Strongest signs first; reasons are already sorted by points, this keeps it so for any caller
export function topReasons(reasons = [], limit = 3) {
    return [...reasons].sort((a, b) => b.points - a.points).slice(0, limit);
}
