// WCAG contrast of every text/background pair the screens use, in light and dark, including the
// banner (inside a closed shadow root, which axe cannot see). The colours are copied from
// extension/ui/tokens.css: update both together. A fifth value is the text's opacity, if any.
// Run: node tools/contrast.mjs   (prints a Markdown table; "large" means 18 px+ or 14 px+ bold,
// "deco" a decoration that carries no information of its own, measured but not required)
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const lum = (rgb) => {
    const [r, g, b] = rgb.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const blend = (fg, bg, alpha) => fg.map((v, i) => Math.round(v * alpha + bg[i] * (1 - alpha)));
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };

// [where, text, background, kind, alpha of the text]; kind: text (4.5), large (3), ui (3, non-text), deco
const LIGHT = [
    ["Body text on page background", "#3D3A4B", "#FFFDF7", "text"],
    ["Muted text on page background", "#6B6779", "#FFFDF7", "text"],
    ["Muted text on a card (white)", "#6B6779", "#FFFFFF", "text"],
    ["Muted text on sunken surface (trusted list)", "#6B6779", "#F7F3E8", "text"],
    ["Safe card: ink on mint", "#1E6A4F", "#B5EAD7", "text"],
    ["Suspicious card: ink on peach", "#8F4210", "#FFCBA4", "text"],
    ["Danger card: ink on pink", "#7E1626", "#FF9AA2", "text"],
    ["Danger card joke (12 px, italic)", "#7E1626", "#FF9AA2", "text"],
    ["Plain hero: text on water-light", "#3D3A4B", "#E6F4F9", "text"],
    ["Hostname chip (white 72 %) on pink, text", "#3D3A4B", "#FFFFFF@0.72/#FF9AA2", "text"],
    ["Badge in hero: danger ink on white", "#7E1626", "#FFFFFF", "text"],
    ["Risk number (danger) on white, 13 px bold", "#C73744", "#FFFFFF", "text"],
    ["Risk number (safe) on white", "#1E6A4F", "#FFFFFF", "text"],
    ["Risk number (suspicious) on white", "#8F4210", "#FFFFFF", "text"],
    ["Primary button: text on duck yellow", "#3D3A4B", "#FFD966", "text"],
    ["Danger button: white on stop red", "#FFFFFF", "#C73744", "text"],
    ["Link: water-ink on page background", "#1B5E7A", "#FFFDF7", "text"],
    ["About card: text on duck-light", "#3D3A4B", "#FFF4CC", "text"],
    ["About card link: water-ink on duck-light", "#1B5E7A", "#FFF4CC", "text"],
    ["Warning page: title (danger ink) on pink, 28 px", "#7E1626", "#FF9AA2", "large"],
    ["Warning page: text on pink", "#3D3A4B", "#FF9AA2", "text"],
    ["Warning page: muted (label, joke, ghost link) on pink", "#4F3A44", "#FF9AA2", "text"],
    ["Options 'Đã lưu' (safe ink) on page", "#1E6A4F", "#FFFDF7", "text"],
    ["Options error text (stop red) on white card", "#C73744", "#FFFFFF", "text"],
    ["Focus ring on page background", "#1B5E7A", "#FFFDF7", "ui"],
    ["Focus ring on the pink warning page", "#1B5E7A", "#FF9AA2", "ui"],
    ["Switch ON: track ring (control border) on white card", "#8C8678", "#FFFFFF", "ui"],
    ["Switch ON: dark knob on yellow track", "#3D3A4B", "#FFD966", "ui"],
    ["Switch OFF: track border on white card", "#8C8678", "#FFFFFF", "ui"],
    ["Switch OFF: track border on sunken track", "#8C8678", "#F7F3E8", "ui"],
    ["Switch OFF: knob (muted) on sunken track", "#6B6779", "#F7F3E8", "ui"],
    ["Text field border on white card", "#8C8678", "#FFFFFF", "ui"],
    ["Text field border on the field (page background)", "#8C8678", "#FFFDF7", "ui"],
    ["Secondary button border on white card", "#8C8678", "#FFFFFF", "ui"],
    ["Banner: text on white", "#3D3A4B", "#FFFFFF", "text"],
    ["Banner: host (muted) on white", "#6B6779", "#FFFFFF", "text"],
    ["Banner suspicious title on white", "#8F4210", "#FFFFFF", "text"],
    ["Banner danger title on white", "#7E1626", "#FFFFFF", "text"],
    ["Banner: suspicious top border (peach) on white; the title and the duck show the level", "#FFCBA4", "#FFFFFF", "deco"],
    ["Badge 'Đáng ngờ': ink on peach", "#8F4210", "#FFCBA4", "text"],
    ["Badge 'Lừa đảo': white on stop red", "#FFFFFF", "#C73744", "text"],
];
const DARK = [
    ["Body text on page background", "#EDEAF5", "#1F1D29", "text"],
    ["Muted text on page background", "#B4AEC6", "#1F1D29", "text"],
    ["Muted text on a card", "#B4AEC6", "#2A2737", "text"],
    ["Safe card: ink on dark mint", "#B5EAD7", "#1F3D34", "text"],
    ["Suspicious card: ink on dark peach", "#FFCBA4", "#4A3224", "text"],
    ["Danger card: ink on dark pink", "#FFB3B9", "#4D2229", "text"],
    ["Danger card joke (12 px, italic)", "#FFB3B9", "#4D2229", "text"],
    ["Plain hero: text on dark water", "#EDEAF5", "#1E3440", "text"],
    ["Risk number (danger) on card", "#FFB3B9", "#2A2737", "text"],
    ["Primary button: text on duck yellow", "#2A2737", "#FFD966", "text"],
    ["Danger button: white on stop red", "#FFFFFF", "#C73744", "text"],
    ["Link on page background", "#A8D8EA", "#1F1D29", "text"],
    ["About card: text on dark duck-light", "#EDEAF5", "#3B3420", "text"],
    ["Warning page: title on dark warning background", "#FFB3B9", "#2B1E26", "large"],
    ["Warning page: muted on dark warning background", "#B4AEC6", "#2B1E26", "text"],
    ["Options 'Đã lưu' (safe ink) on page", "#B5EAD7", "#1F1D29", "text"],
    ["Options error text (danger-value) on card", "#FFB3B9", "#2A2737", "text"],
    ["Focus ring on page background", "#A8D8EA", "#1F1D29", "ui"],
    ["Switch ON: yellow track on card", "#FFD966", "#2A2737", "ui"],
    ["Switch ON: dark knob on yellow track", "#2A2737", "#FFD966", "ui"],
    ["Switch OFF: track border on card", "#85809A", "#2A2737", "ui"],
    ["Text field border on card", "#85809A", "#2A2737", "ui"],
    ["Text field border on the field (page background)", "#85809A", "#1F1D29", "ui"],
    ["Secondary button border on card", "#85809A", "#2A2737", "ui"],
    ["Banner: text on dark surface", "#EDEAF5", "#2A2737", "text"],
    ["Banner: host (muted) on dark surface", "#B4AEC6", "#2A2737", "text"],
    ["Banner danger title on dark surface", "#FFB3B9", "#2A2737", "text"],
    ["Badge 'Đáng ngờ': ink on dark peach", "#FFCBA4", "#4A3224", "text"],
];

const parseBg = (bg) => {
    if (!bg.includes("@")) return hex(bg);
    const [top, under] = bg.split("/");
    const [c, a] = top.split("@");
    return blend(hex(c), hex(under), Number(a));
};
const NEED = { text: 4.5, large: 3, ui: 3, deco: 3 };
const rows = [];
for (const [theme, list] of [["light", LIGHT], ["dark", DARK]]) {
    for (const [where, fg, bg, kind, alpha = 1] of list) {
        const back = parseBg(bg);
        const front = alpha < 1 ? blend(hex(fg), back, alpha) : hex(fg);
        const r = ratio(front, back);
        rows.push(`| ${theme} | ${where} | ${fg}${alpha < 1 ? ` @${alpha}` : ""} | ${bg} | ${r.toFixed(2)} | ${NEED[kind]} | ${r >= NEED[kind] ? "đạt" : kind === "deco" ? "trang trí, không bắt buộc" : "**KHÔNG ĐẠT**"} |`);
    }
}
console.log("| Giao diện | Cặp màu | Chữ/viền | Nền | Tỉ lệ | Cần | Kết quả |\n|---|---|---|---|---|---|---|");
console.log(rows.join("\n"));
