// The popup's only link to the extension logic: three functions, nothing else.

// The result the background keeps for the tab the user is looking at
export async function getPopupModel() {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id) return { status: "unsupported" };
    return chrome.runtime.sendMessage({ type: "popup:get", tabId: tab.id });
}

// verdict: "confirmed_phishing" or "false_positive". Resolves to true once the report was sent.
export async function sendReport(model, verdict) {
    return (await chrome.runtime.sendMessage({ type: "report", host: model.host, shownLevel: model.level, verdict })) === true;
}

export function openSettings() {
    chrome.runtime.openOptionsPage();
}
