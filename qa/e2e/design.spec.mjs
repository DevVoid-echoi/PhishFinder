// Design: the bundled Nunito really draws the Vietnamese letters, the colours on screen come from
// the tokens, radii are from the scale, the five ducks and the toolbar icons at their real sizes,
// and every screen at zoom levels from 80 % to 200 % and on a HiDPI screen.
import { mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { expect, test } from "@playwright/test";
import { openOnboarding, openOptions, openPopup, openWarning, overflowsX, shot } from "./helpers.mjs";

const OUT = fileURLToPath(new URL("../.results", import.meta.url));
mkdirSync(OUT, { recursive: true });
const SPECIMEN = "ă â đ ê ô ơ ư — Ă Â Đ Ê Ô Ơ Ư — ệ ữ ỹ ặ ấ ở ợ ự ừ ỷ ỵ — Đừng nhập mật khẩu, mã OTP hay thông tin thẻ";

test("Nunito (bundled) draws every Vietnamese letter, at regular and bold weight", async ({ page }) => {
    await openPopup(page, { fixture: "danger" });
    await page.evaluate((s) => {
        for (const weight of [500, 800, 900]) {
            const p = document.createElement("p");
            p.className = "qa-specimen";
            p.style.cssText = `font-size: 28px; font-weight: ${weight}; margin: 8px 0;`;
            p.textContent = s;
            document.getElementById("app").append(p);
        }
    }, SPECIMEN);
    await page.evaluate(() => document.fonts.ready);
    const client = await page.context().newCDPSession(page);
    await client.send("DOM.enable");
    await client.send("CSS.enable");
    const { root } = await client.send("DOM.getDocument");
    const { nodeIds } = await client.send("DOM.querySelectorAll", { nodeId: root.nodeId, selector: ".qa-specimen, .pf-hero__title, .pf-reasons__item" });
    const fonts = new Set();
    for (const nodeId of nodeIds) {
        const { fonts: used } = await client.send("CSS.getPlatformFontsForNode", { nodeId });
        for (const f of used) fonts.add(f.familyName);
    }
    test.info().annotations.push({ type: "fonts", description: [...fonts].join(", ") });
    expect([...fonts].filter((f) => !/^Nunito\b/.test(f))).toEqual([]);
    await page.setViewportSize({ width: 1200, height: 900 });
    await shot(page.locator("#app"), "design-font-specimen");
});

// Colours the computed styles may use: the tokens (light and dark), plus white, transparent and the
// translucent shadows and chips defined in tokens.css
const TOKEN_HEX = `FFD966 FFF4CC 5E4500 A8D8EA E6F4F9 1B5E7A B5EAD7 1E6A4F FFCBA4 8F4210 FF9AA2 7E1626 C73744 6FCFAB F5A46A FFFDF7
FFFFFF F7F3E8 ECE6D6 3D3A4B 6B6779 4F3A44 3B3420 FFE08A 1E3440 1F3D34 4A3224 4D2229 FFB3B9 1F1D29 2A2737 24222F 3A3648 EDEAF5 B4AEC6 2B1E26 8C8678 85809A`.split(/\s+/);
const toRgb = (hex) => `rgb(${parseInt(hex.slice(0, 2), 16)}, ${parseInt(hex.slice(2, 4), 16)}, ${parseInt(hex.slice(4, 6), 16)})`;
const ALLOWED = new Set([...TOKEN_HEX.map(toRgb), "rgba(0, 0, 0, 0)", "rgba(255, 255, 255, 0.72)", "rgba(0, 0, 0, 0.28)"]);

async function offTokenColours(page) {
    return page.evaluate((allowed) => {
        const set = new Set(allowed);
        const found = {};
        for (const el of document.querySelectorAll("body *:not(svg *):not(svg)")) {
            const s = getComputedStyle(el);
            if (s.opacity === "0") continue; // e.g. the real checkbox under the switch, never seen
            for (const prop of ["color", "background-color", "border-top-color", "outline-color"]) {
                const value = s[prop];
                if (prop === "border-top-color" && s.borderTopStyle === "none") continue;
                if (prop === "outline-color" && s.outlineStyle === "none") continue;
                if (!set.has(value)) found[`${prop}: ${value}`] = `${el.tagName.toLowerCase()}.${[...el.classList].join(".")}`;
            }
        }
        return found;
    }, [...ALLOWED]);
}

for (const theme of ["light", "dark"]) {
    test(`every colour on screen is a design token (${theme})`, async ({ page }) => {
        await page.emulateMedia({ colorScheme: theme });
        const report = {};
        for (const [name, open] of [["popup-danger", (p) => openPopup(p, { fixture: "danger" })], ["popup-safe", (p) => openPopup(p, { fixture: "safe" })],
            ["warning", (p) => openWarning(p, { fixture: "danger" })], ["options", (p) => openOptions(p)], ["onboarding", (p) => openOnboarding(p)]]) {
            await open(page);
            report[name] = await offTokenColours(page);
        }
        writeFileSync(`${OUT}/colours-${theme}.json`, JSON.stringify(report, null, 2));
        test.info().annotations.push({ type: "off-token", description: JSON.stringify(report) });
        expect(Object.values(report).flatMap(Object.keys)).toEqual([]);
    });
}

test("border radii come from the scale (6, 12, 16, 20, 999 px, circles)", async ({ page }) => {
    const radii = new Set();
    for (const open of [(p) => openPopup(p, { fixture: "danger" }), (p) => openWarning(p, { fixture: "danger" }), (p) => openOptions(p, { initial: { settings: { trusted: ["a.example"] } } }), (p) => openOnboarding(p)]) {
        await open(page);
        for (const r of await page.evaluate(() => [...document.querySelectorAll("body *:not(svg *)")].map((el) => getComputedStyle(el).borderTopLeftRadius).filter((r) => r !== "0px"))) radii.add(r);
    }
    test.info().annotations.push({ type: "radii", description: [...radii].join(", ") });
    expect([...radii].filter((r) => !["12px", "16px", "20px", "999px", "50%", "6px"].includes(r))).toEqual([]);
});

test("the five ducks side by side, and the toolbar icons at 16, 32, 48 and 128 px (and enlarged)", async ({ page }) => {
    await page.setViewportSize({ width: 1100, height: 700 });
    await page.goto("/qa/pages/plain.html");
    await page.setContent(`<!doctype html><html><head><link rel="stylesheet" href="/extension/ui/base.css"></head>
<body style="padding:24px;background:#FFFDF7"><div id="ducks" style="display:flex;gap:24px;align-items:end"></div>
<div id="icons" style="display:flex;gap:24px;align-items:end;margin-top:24px">
${[16, 32, 48, 128].map((s) => `<figure style="margin:0;text-align:center"><img src="/extension/ui/icons/icon-${s}.png" width="${s}" height="${s}"><figcaption>${s}px</figcaption></figure>`).join("")}
${[16, 32].map((s) => `<figure style="margin:0;text-align:center"><img src="/extension/ui/icons/icon-${s}.png" width="128" height="128" style="image-rendering:pixelated"><figcaption>${s}px x${128 / s}</figcaption></figure>`).join("")}
</div>
<div id="dark" style="display:flex;gap:24px;align-items:end;margin-top:24px;padding:16px;background:#202124">
${[16, 32, 48].map((s) => `<img src="/extension/ui/icons/icon-${s}.png" width="${s}" height="${s}">`).join("")}<span style="color:#ddd">thanh công cụ nền tối</span></div>
<script type="module">
import { createDuck, MOODS } from "/extension/ui/components/mascot.js";
for (const m of MOODS) { const f = document.createElement("figure"); f.style.margin = "0"; f.append(createDuck(m, m, 160)); const c = document.createElement("figcaption"); c.textContent = m; c.style.textAlign = "center"; f.append(c); document.getElementById("ducks").append(f); }
</script></body></html>`, { waitUntil: "networkidle" });
    await page.waitForFunction(() => document.querySelectorAll("#ducks svg").length === 5);
    await shot(page, "design-ducks-and-icons");
});

for (const [label, width, height, dpr] of [["zoom80", 1600, 1000, 1], ["zoom100", 1280, 800, 1], ["zoom150", 853, 533, 1], ["zoom200", 640, 400, 1], ["hidpi", 1280, 800, 2]]) {
    test(`pages at ${label}: no horizontal scrolling`, async ({ browser }) => {
        const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: dpr, baseURL: `http://localhost:${process.env.QA_PORT ?? 4173}` });
        const page = await context.newPage();
        const results = {};
        for (const [name, open] of [["warning", (p) => openWarning(p, { fixture: "many_subdomains" })], ["options", (p) => openOptions(p)], ["onboarding", (p) => openOnboarding(p)]]) {
            await open(page);
            results[name] = await overflowsX(page);
            if (label === "zoom200" || label === "hidpi") await shot(page, `zoom-${label}-${name}`);
        }
        await context.close();
        expect(results).toEqual({ warning: false, options: false, onboarding: false });
    });
}

test("popup at 200 % zoom (CSS zoom on the page) keeps everything inside 800 px, Chrome's popup limit", async ({ page }) => {
    await openPopup(page, { fixture: "danger" });
    await page.setViewportSize({ width: 800, height: 600 });
    await page.evaluate(() => { document.documentElement.style.zoom = "2"; });
    const width = await page.evaluate(() => document.documentElement.scrollWidth);
    await shot(page, "zoom-popup-200");
    expect(width).toBeLessThanOrEqual(800);
});
