// The warning page's only link to the extension logic.

// { model, url }: the page this warning replaced, kept by the background for this tab
export async function getWarningModel() {
    return chrome.runtime.sendMessage({ type: "warning:get" });
}

export function goBack() {
    if (history.length > 1) history.back();
    else chrome.tabs.update({ url: "chrome://newtab" });
}

// The background lets this host through once in this tab, then opens the page
export async function proceed() {
    await chrome.runtime.sendMessage({ type: "warning:proceed" });
}
