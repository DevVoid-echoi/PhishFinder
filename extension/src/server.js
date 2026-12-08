// The two server calls: domain reputation (hostname only, cached for a day) and user reports.
import { API } from "./config.js";

const DAY_MS = 24 * 60 * 60 * 1000;
// The server's TLS check alone can take about 10 seconds for a new host
const TIMEOUT_MS = 15000;

export async function reputation(host) {
    const key = `rep:${host}`;
    const cached = (await chrome.storage.session.get(key))[key];
    if (cached && Date.now() - cached.at < DAY_MS) return cached.result;
    const resp = await fetch(`${API}/v1/reputation?host=${encodeURIComponent(host)}`, { signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (!resp.ok) throw new Error(`reputation answered ${resp.status}`);
    const result = await resp.json();
    await chrome.storage.session.set({ [key]: { at: Date.now(), result } });
    return result;
}

// shownLevel: the level the user saw; verdict: "confirmed_phishing" or "false_positive"
export async function report(host, shownLevel, verdict) {
    const resp = await fetch(`${API}/v1/report`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            host, shown_level: shownLevel, verdict, extension_version: chrome.runtime.getManifest().version,
        }),
        signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    return resp.ok;
}
