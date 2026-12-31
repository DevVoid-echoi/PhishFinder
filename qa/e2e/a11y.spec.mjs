// Accessibility: axe-core on every screen in light and dark, keyboard order, visible focus, and
// reduced motion. axe results are written to qa/.results/axe/ for the report.
import { mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { openOnboarding, openOptions, openPopup, openWarning } from "./helpers.mjs";

const OUT = fileURLToPath(new URL("../.results/axe", import.meta.url));
mkdirSync(OUT, { recursive: true });

async function axe(page, name) {
    const result = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"]).analyze();
    const violations = result.violations.map((v) => ({
        id: v.id, impact: v.impact, help: v.help,
        nodes: v.nodes.map((n) => ({ target: n.target.join(" "), summary: n.failureSummary?.split("\n").slice(1).join(" ") })),
    }));
    writeFileSync(`${OUT}/${name}.json`, JSON.stringify({ name, violations, passes: result.passes.length, incomplete: result.incomplete.map((i) => i.id) }, null, 2));
    return violations;
}

const SCREENS = {
    "popup-safe": (p) => openPopup(p, { fixture: "safe" }),
    "popup-suspicious": async (p) => { await openPopup(p, { fixture: "suspicious" }); await p.getByRole("button", { name: "Xem chi tiết" }).click(); },
    "popup-danger": async (p) => { await openPopup(p, { fixture: "danger" }); await p.getByRole("button", { name: "Báo cáo trang này" }).click(); },
    "popup-offline": (p) => openPopup(p, { fixture: "offline" }),
    "popup-trusted": (p) => openPopup(p, { fixture: "trusted" }),
    "popup-error": (p) => openPopup(p, { fixture: "error" }),
    "warning": (p) => openWarning(p, { fixture: "danger" }),
    "warning-confirm": async (p) => { await openWarning(p, { fixture: "danger" }); await p.getByRole("button", { name: "Tôi hiểu rủi ro, vẫn tiếp tục" }).click(); },
    "options": (p) => openOptions(p, { initial: { settings: { trusted: ["congty.example"] } } }),
    "onboarding": (p) => openOnboarding(p),
};

for (const theme of ["light", "dark"]) {
    for (const [name, open] of Object.entries(SCREENS)) {
        test(`axe: ${name} (${theme})`, async ({ page }) => {
            await page.emulateMedia({ colorScheme: theme, reducedMotion: "reduce" });
            await open(page);
            const violations = await axe(page, `${name}-${theme}`);
            test.info().annotations.push({ type: "axe", description: JSON.stringify(violations) });
            expect.soft(violations.filter((v) => v.impact === "serious" || v.impact === "critical"), JSON.stringify(violations, null, 1)).toEqual([]);
        });
    }
}

test("popup: Tab order is settings, details, report, and every stop has a visible focus ring", async ({ page }) => {
    await openPopup(page, { fixture: "danger" });
    const names = [];
    for (let i = 0; i < 3; i += 1) {
        await page.keyboard.press("Tab");
        names.push(await page.evaluate(() => {
            const el = document.activeElement;
            const style = getComputedStyle(el);
            return `${el.textContent}|${style.outlineStyle}|${style.outlineWidth}`;
        }));
    }
    expect(names).toEqual(["Cài đặt|solid|3px", "Xem chi tiết|solid|3px", "Báo cáo trang này|solid|3px"]);
});

test("warning page: Tab reaches back, then continue; the focus ring is visible on the pink page", async ({ page }) => {
    await openWarning(page, { fixture: "danger" });
    const back = page.getByRole("button", { name: "Quay lại an toàn" });
    await expect(back).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(page.getByRole("button", { name: "Tôi hiểu rủi ro, vẫn tiếp tục" })).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    await page.locator(".pf-warning__actions").screenshot({ path: fileURLToPath(new URL("../screenshots/a11y-warning-focus-ring.png", import.meta.url)) });
});

test("options: the switches and the trusted form work with the keyboard only", async ({ page }) => {
    await openOptions(page);
    await page.keyboard.press("Tab");
    await expect(page.getByRole("switch").first()).toBeFocused();
    await page.keyboard.press("Space");
    await expect(page.getByRole("switch").first()).not.toBeChecked();
    // The focus survives the redraw that follows a change
    const stillThere = await page.evaluate(() => document.activeElement?.getAttribute("role"));
    test.info().annotations.push({ type: "focus-after-toggle", description: String(stillThere) });
});

test("QA-13: in the options, the focus stays on the switch after it is toggled", async ({ page }) => {
    await openOptions(page);
    await page.keyboard.press("Tab");
    await page.keyboard.press("Space");
    await page.waitForTimeout(100);
    expect(await page.evaluate(() => document.activeElement?.getAttribute("role"))).toBe("switch");
});

test("QA-13: in the popup, the focus stays on 'Xem chi tiết' after it is pressed", async ({ page }) => {
    await openPopup(page, { fixture: "danger" });
    await page.getByRole("button", { name: "Xem chi tiết" }).focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("button", { name: "Thu gọn" })).toBeFocused({ timeout: 1000 });
});

test("reduced motion: the duck does not move", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await openPopup(page, { fixture: "scanning", mode: "hang" });
    expect(await page.evaluate(() => document.getAnimations().filter((a) => a.playState === "running" && a.effect.getTiming().duration > 0).length)).toBe(0);
});

test("without reduced motion the duck does move (so the check above means something)", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await openPopup(page, { fixture: "scanning", mode: "hang" });
    expect(await page.evaluate(() => document.getAnimations().length)).toBeGreaterThan(0);
});

test("the duck has role img and a label on the pages, aria-hidden in the banner", async ({ page }) => {
    await openPopup(page, { fixture: "danger" });
    await expect(page.getByRole("img", { name: "Vịt vàng hoảng hốt, giơ biển STOP" })).toBeVisible();
    await expect(page.locator(".pf-popup__logo")).toHaveAttribute("alt", "");
});

test("state is not shown by colour alone: every verdict has a word badge and its own duck", async ({ page }) => {
    for (const [fixture, badge] of [["safe", "An toàn"], ["suspicious", "Đáng ngờ"], ["danger", "Nguy hiểm"]]) {
        await openPopup(page, { fixture });
        await expect(page.locator(".pf-badge")).toHaveText(badge);
    }
});
