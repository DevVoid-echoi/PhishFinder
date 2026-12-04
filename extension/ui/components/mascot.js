// DuckMascot: the yellow fishing duck in the "sticker" style (white edge, soft shadow, pink cheek).
// duckSvg(mood) returns static SVG markup; createDuck(mood, label) returns an element for a page.
// Colours are fixed in the drawing, so the same SVG works in light and dark mode and as an icon.

export const MOODS = ["safe", "suspicious", "danger", "scanning", "offline"];

const DUCK = "#FFD966";
const SHADE = "#F2BE3C";
const BEAK = "#F59E4C";
const INK = "#3D3A4B";
const CHEEK = "#FF9AA2";
const MINT = "#B5EAD7";
const MINT_INK = "#2F7A60";
const PEACH = "#FFCBA4";
const PEACH_INK = "#8F4210";
const WATER = "#A8D8EA";
const WATER_LIGHT = "#E6F4F9";
const WATER_INK = "#1B5E7A";
const STOP = "#C73744";

// Shapes shared by every mood (viewBox 0 0 160 150, the duck faces right)
const TAIL = "M32 92 L14 78 L22 102 Z";
const BODY = `<ellipse cx="68" cy="100" rx="40" ry="30"/>`;
const HEAD = `<circle cx="76" cy="54" r="25"/>`;
const FEET = `<ellipse cx="56" cy="129" rx="9" ry="4"/><ellipse cx="78" cy="129" rx="9" ry="4"/>`;
const BEAK_CLOSED = "M97 52 C108 51 115 55 115 59 C113 64 105 65 97 63 Z";
const FEATHERS = "M64 33 L68 16 L74 31 Z M74 30 L81 12 L86 30 Z M85 32 L96 19 L95 37 Z";
// The STOP sign is turned to the angle of its stick (from 84,96 to 122,46: 37 degrees)
const SIGN = "M113 12 h18 l13 13 v19 l-13 13 h-18 l-13 -13 v-19 Z";
const SIGN_TILT = "translate(7.9 1.2) rotate(37 122 34.5)";

// The white sticker edge: the outline shapes drawn thick and white under the artwork
function sticker(edge, art) {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 150">
<defs><filter id="pf-sticker-shadow" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="2" stdDeviation="2" flood-color="${INK}" flood-opacity=".22"/></filter></defs>
<g filter="url(#pf-sticker-shadow)"><g fill="#FFFFFF" stroke="#FFFFFF" stroke-width="12" stroke-linejoin="round" stroke-linecap="round">${edge}</g></g>
${art}
</svg>`;
}

const baseEdge = `<path d="${TAIL}"/>${BODY}${HEAD}${FEET}`;

function baseBody(cheekX = 86) {
    return `<path d="${TAIL}" fill="${DUCK}"/>
<g fill="${DUCK}">${BODY}</g>
<g fill="${BEAK}">${FEET}</g>
<g fill="${DUCK}">${HEAD}</g>
<ellipse cx="${cheekX}" cy="64" rx="6" ry="3.8" fill="${CHEEK}" opacity=".85"/>`;
}

const DRAWINGS = {
    // Smiling, the line cast into a calm puddle: nothing caught, nothing to worry about
    safe: sticker(
        `${baseEdge}<path d="${BEAK_CLOSED}"/><line x1="72" y1="100" x2="140" y2="24"/><ellipse cx="138" cy="124" rx="20" ry="7"/>`,
        `${baseBody()}
<path d="${BEAK_CLOSED}" fill="${BEAK}"/>
<path d="M78 49 q6 -8 12 0" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/>
<line x1="72" y1="100" x2="140" y2="24" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/>
<ellipse cx="62" cy="100" rx="18" ry="12" fill="${SHADE}" transform="rotate(-18 62 100)"/>
<ellipse cx="138" cy="124" rx="20" ry="7" fill="${WATER}"/>
<ellipse cx="135" cy="122.5" rx="12" ry="3.6" fill="${WATER_LIGHT}" opacity=".8"/>
<line x1="140" y1="24" x2="140" y2="123" stroke="${INK}" stroke-width="1.3"/>
<g class="pf-ripple" fill="none" stroke="${WATER_INK}" stroke-width="1.4" stroke-linecap="round" opacity=".7">
<path d="M131 124 q9 4 18 0"/><path d="M126 126 q14 6 28 0" opacity=".6"/>
</g>
<path class="pf-twinkle" d="M150 80 l2.5 -6 l2.5 6 l6 2.5 l-6 2.5 l-2.5 6 l-2.5 -6 l-6 -2.5 Z" fill="${DUCK}" stroke="#FFFFFF" stroke-width="2"/>
<path d="M28 52 l1.5 -4 l1.5 4 l4 1.5 l-4 1.5 l-1.5 4 l-1.5 -4 l-4 -1.5 Z" fill="${WATER}"/>`,
    ),

    // Squinting through a magnifying glass at an odd fish
    suspicious: sticker(
        `${baseEdge}<path d="${BEAK_CLOSED}"/><line x1="92" y1="102" x2="114" y2="86"/><circle cx="124" cy="77" r="14"/>`,
        `${baseBody()}
<path d="${BEAK_CLOSED}" fill="${BEAK}"/>
<path d="M79 50 h11" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/>
<path d="M77 41 l13 4" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>
<ellipse cx="126" cy="77" rx="8" ry="5.5" fill="${PEACH}"/>
<path d="M133 77 L140 71 L140 83 Z" fill="${PEACH}"/>
<circle cx="122" cy="76" r="1.5" fill="${PEACH_INK}"/>
<circle cx="124" cy="77" r="13" fill="${WATER_LIGHT}" opacity=".45"/>
<line x1="92" y1="102" x2="114" y2="86" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>
<circle cx="124" cy="77" r="13" fill="none" stroke="${INK}" stroke-width="4"/>
<path d="M117 70 q3 -3 7 -3" fill="none" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round"/>
<ellipse cx="84" cy="98" rx="17" ry="11" fill="${SHADE}" transform="rotate(-40 84 98)"/>
<text x="146" y="58" text-anchor="middle" font-family="Nunito, ui-rounded, system-ui, sans-serif" font-size="20" font-weight="900" fill="${PEACH_INK}" stroke="#FFFFFF" stroke-width="3" paint-order="stroke">?</text>`,
    ),

    // Feathers up, eye wide, holding up a STOP sign
    danger: sticker(
        `${baseEdge}<path d="${FEATHERS}"/><path d="M97 46 L117 52 L114 66 L97 66 Z"/><line x1="84" y1="96" x2="122" y2="46"/><path d="${SIGN}" transform="${SIGN_TILT}"/>`,
        `<path d="${TAIL}" fill="${DUCK}"/>
<g fill="${DUCK}">${BODY}</g>
<g fill="${BEAK}">${FEET}</g>
<path d="${FEATHERS}" fill="${DUCK}"/>
<g fill="${DUCK}">${HEAD}</g>
<ellipse cx="80" cy="66" rx="6" ry="3.8" fill="${CHEEK}" opacity=".85"/>
<path d="M97 47 C108 45 116 49 116 53 L97 55 Z" fill="${BEAK}"/>
<path d="M97 59 L114 61 C112 69 103 70 97 66 Z" fill="${BEAK}"/>
<ellipse cx="84" cy="46" rx="8.5" ry="9.5" fill="#FFFFFF" stroke="${INK}" stroke-width="1.5"/>
<circle cx="86" cy="47" r="2.4" fill="${INK}"/>
<path d="M74 34 l14 -6" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>
<path d="M56 36 q-5 8 0 11 q5 -3 0 -11 Z" fill="${WATER}"/>
<path d="M48 46 q-4 6 0 8 q4 -2 0 -8 Z" fill="${WATER}"/>
<line x1="84" y1="96" x2="122" y2="46" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/>
<ellipse cx="80" cy="94" rx="17" ry="11" fill="${SHADE}" transform="rotate(-50 80 94)"/>
<g transform="${SIGN_TILT}">
<path d="${SIGN}" fill="${STOP}"/>
<text x="122" y="39" text-anchor="middle" font-family="Nunito, ui-rounded, system-ui, sans-serif" font-size="12" font-weight="900" fill="#FFFFFF">STOP</text>
</g>`,
    ),

    // Line cast, the float bobbing on the water (animated by mascot.css)
    scanning: sticker(
        `${baseEdge}<path d="${BEAK_CLOSED}"/><line x1="72" y1="100" x2="132" y2="34"/><circle cx="140" cy="108" r="7"/>`,
        `${baseBody()}
<path d="${BEAK_CLOSED}" fill="${BEAK}"/>
<g class="pf-blink"><ellipse cx="85" cy="49" rx="4" ry="4.6" fill="${INK}"/><circle cx="86.5" cy="47" r="1.4" fill="#FFFFFF"/></g>
<line x1="72" y1="100" x2="132" y2="34" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/>
<ellipse cx="62" cy="100" rx="18" ry="12" fill="${SHADE}" transform="rotate(-18 62 100)"/>
<path d="M132 34 C138 60 140 86 140 102" fill="none" stroke="${INK}" stroke-width="1.3"/>
<path d="M106 118 q6 -4 12 0 t12 0 t12 0 t12 0" fill="none" stroke="${WATER}" stroke-width="3" stroke-linecap="round"/>
<path d="M114 126 q6 -3 12 0 t12 0 t12 0" fill="none" stroke="${WATER}" stroke-width="2" stroke-linecap="round" opacity=".7"/>
<g class="pf-bob">
<circle cx="140" cy="108" r="6.5" fill="#FFFFFF" stroke="${INK}" stroke-width="1.2"/>
<path d="M133.5 108 a6.5 6.5 0 0 1 13 0 Z" fill="${STOP}"/>
<line x1="140" y1="101.5" x2="140" y2="97" stroke="${INK}" stroke-width="1.5" stroke-linecap="round"/>
</g>`,
    ),

    // Dozing next to the rod: the check could not run (offline or an error)
    offline: sticker(
        `<path d="${TAIL}"/>${BODY}${FEET}<g transform="rotate(10 76 76)">${HEAD}<path d="${BEAK_CLOSED}"/></g><line x1="70" y1="112" x2="152" y2="126"/>`,
        `<path d="${TAIL}" fill="${DUCK}"/>
<g fill="${DUCK}">${BODY}</g>
<g fill="${BEAK}">${FEET}</g>
<line x1="70" y1="112" x2="152" y2="126" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/>
<path d="M152 126 q5 4 0 9" fill="none" stroke="${INK}" stroke-width="1.3"/>
<ellipse cx="60" cy="102" rx="18" ry="11" fill="${SHADE}" transform="rotate(-8 60 102)"/>
<g transform="rotate(10 76 76)">
<g fill="${DUCK}">${HEAD}</g>
<ellipse cx="86" cy="64" rx="6" ry="3.8" fill="${CHEEK}" opacity=".85"/>
<path d="${BEAK_CLOSED}" fill="${BEAK}"/>
<path d="M79 50 q5 5 10 0" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>
</g>
<g class="pf-z" fill="${WATER_INK}" stroke="#FFFFFF" stroke-width="3" paint-order="stroke" font-family="Nunito, ui-rounded, system-ui, sans-serif" font-weight="900">
<text x="104" y="40" font-size="11">z</text><text x="114" y="30" font-size="14">z</text><text x="126" y="19" font-size="18">Z</text>
</g>`,
    ),
};

// The logo: the head only. small=true is the 16 and 32 px icon: thinner edge, no shadow, no eye glint
export function logoSvg({ small = false } = {}) {
    const edge = small ? 10 : 14;
    const shadow = small ? "" : ` filter="url(#pf-logo-shadow)"`;
    const glint = small ? "" : `<circle cx="68" cy="48" r="2.2" fill="#FFFFFF"/>`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
<defs><filter id="pf-logo-shadow" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="2" stdDeviation="2" flood-color="${INK}" flood-opacity=".22"/></filter></defs>
<g fill="#FFFFFF" stroke="#FFFFFF" stroke-width="${edge}" stroke-linejoin="round"${shadow}>
<circle cx="54" cy="64" r="40"/><path d="M90 54 C107 53 118 60 118 66 C115 75 103 77 90 74 Z"/>
</g>
<circle cx="54" cy="64" r="40" fill="${DUCK}"/>
<ellipse cx="70" cy="79" rx="9" ry="5.5" fill="${CHEEK}"/>
<path d="M90 54 C107 53 118 60 118 66 C115 75 103 77 90 74 Z" fill="${BEAK}"/>
<ellipse cx="66" cy="51" rx="6.5" ry="7.5" fill="${INK}"/>
${glint}
</svg>`;
}

export function duckSvg(mood) {
    const svg = DRAWINGS[mood];
    if (!svg) throw new Error(`Unknown mood: ${mood}`);
    return svg;
}

// label: what a screen reader says, from the i18n file. The markup is our own static drawing,
// never text from a web page, so parsing it with a template is safe.
export function createDuck(mood, label, size = 120) {
    const template = document.createElement("template");
    template.innerHTML = duckSvg(mood).trim();
    const svg = template.content.firstElementChild;
    svg.classList.add("pf-duck", `pf-duck--${mood}`);
    svg.setAttribute("width", String(size));
    svg.setAttribute("height", String(Math.round(size * 150 / 160)));
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", label);
    return svg;
}
