// The popup's only link to the extension logic. The UI calls these three functions and nothing else,
// so the logic can change without touching the screens.
//
// Until the background answers with a PageModel (see ui/model.js), the popup shows the error state:
// getPopupModel() must be replaced by a call to the background for the current tab, and sendReport()
// by a call to POST /v1/report through the background.

export async function getPopupModel() {
    return { status: "error" };
}

// verdict: "confirmed_phishing" or "false_positive". Resolves to true once the report was sent.
export async function sendReport(model, verdict) {
    void model;
    void verdict;
    return false;
}

export function openSettings() {
    globalThis.chrome?.runtime?.openOptionsPage?.();
}
