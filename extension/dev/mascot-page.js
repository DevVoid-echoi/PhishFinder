// Fills dev/mascot.html: every mood and every icon size on a light and a dark panel
import { MOODS, createDuck } from "../ui/components/mascot.js";

const NAMES = { safe: "An toàn", suspicious: "Đáng ngờ", danger: "Nguy hiểm", scanning: "Đang quét", offline: "Lỗi / offline" };

function cell(child, caption) {
    const div = document.createElement("div");
    div.className = "cell";
    const span = document.createElement("span");
    span.textContent = caption;
    div.append(child, span);
    return div;
}

function icon(size) {
    const img = document.createElement("img");
    img.src = `../ui/icons/icon-${size}.png`;
    img.width = size;
    img.height = size;
    img.alt = "";
    return img;
}

for (const theme of ["light", "dark"]) {
    const moods = document.getElementById(`moods-${theme}`);
    for (const mood of MOODS) moods.append(cell(createDuck(mood, NAMES[mood], 160), NAMES[mood]));
    const icons = document.getElementById(`icons-${theme}`);
    for (const size of [128, 48, 32, 16]) icons.append(cell(icon(size), `${size} px`));
}
