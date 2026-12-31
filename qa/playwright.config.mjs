// QA end-to-end tests of the extension UI. Run from qa/: npm run test:e2e
// "pages" opens the UI pages from a local server with the bridges mocked; "extension" loads the
// unpacked extension into Chromium; "chrome-stable" repeats the smoke test in the installed Chrome.
import { defineConfig } from "@playwright/test";

const PORT = Number(process.env.QA_PORT ?? 4173);

export default defineConfig({
    testDir: "./e2e",
    outputDir: "./.results/artifacts",
    globalSetup: "./e2e/global-setup.mjs",
    timeout: 30_000,
    expect: { timeout: 5_000 },
    fullyParallel: true,
    reporter: [["list"], ["json", { outputFile: ".results/results.json" }]],
    use: {
        baseURL: `http://localhost:${PORT}`,
        locale: "vi-VN",
        trace: "retain-on-failure",
    },
    webServer: {
        command: "node server.mjs",
        url: `http://localhost:${PORT}/qa/pages/plain.html`,
        reuseExistingServer: true,
        env: { QA_PORT: String(PORT) },
    },
    projects: [
        { name: "pages", testIgnore: [/extension\.spec/, /compat-stable\.spec/], use: { browserName: "chromium", channel: "chromium" } },
        { name: "extension", testMatch: /extension\.spec/, workers: 1 },
        { name: "chrome-stable", testMatch: /compat-stable\.spec/, use: { browserName: "chromium", channel: "chrome" } },
    ],
});
