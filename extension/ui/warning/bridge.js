// The warning page's only link to the extension logic.
//
// getWarningModel() must return the blocked page's PageModel (ui/model.js) and the URL to open if the
// user continues. Until the logic provides it, the page reads only ?host= from its own address and
// shows the warning without reasons; "continue" then does nothing.

export async function getWarningModel() {
    const host = new URLSearchParams(location.search).get("host") ?? "";
    return { model: { status: "ready", level: "dangerous", host, reasons: [] }, url: null };
}

export function goBack() {
    if (history.length > 1) history.back();
    else globalThis.chrome?.tabs?.update?.({ url: "chrome://newtab" });
}

// Must tell the background to let this URL through once, then open it
export async function proceed(url) {
    void url;
}
