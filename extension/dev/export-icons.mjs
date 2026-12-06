// Write the logo SVGs into ui/icons/. The PNGs the manifest needs are rendered from them with
// dev/render-icons.sh (Chrome cannot use SVG icons in the manifest or the toolbar).
import { writeFileSync } from "node:fs";
import { logoSvg } from "../ui/components/mascot.js";

const dir = new URL("../ui/icons/", import.meta.url);
writeFileSync(new URL("logo.svg", dir), logoSvg() + "\n");
writeFileSync(new URL("logo-small.svg", dir), logoSvg({ small: true }) + "\n");
console.log("ui/icons/logo.svg and ui/icons/logo-small.svg written");
