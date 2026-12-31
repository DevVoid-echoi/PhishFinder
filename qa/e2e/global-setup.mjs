// Builds extension/dist and the QA build (qa/.build/ext) once before the tests
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

export default function globalSetup() {
    const at = (path) => fileURLToPath(new URL(path, import.meta.url));
    execFileSync("npm", ["run", "build", "--silent"], { cwd: at("../../extension"), stdio: "inherit" });
    execFileSync(process.execPath, [at("../ext/build.mjs")], { stdio: "inherit" });
}
