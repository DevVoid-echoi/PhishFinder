// The settings page's only link to the extension logic.
//
// Settings are kept in chrome.storage.local under "settings":
// { features: { warning_page, facebook_badges, page_analysis }, trusted: [host, ...] }.
// The background must read the same key. Turning page_analysis on must also ask Chrome for
// permission to read pages (chrome.permissions.request), which belongs to the extension logic;
// until then the switch is only stored. Outside the extension (previews) settings live in memory.

export const DEFAULT_SETTINGS = {
    features: { warning_page: true, facebook_badges: true, page_analysis: false },
    trusted: [],
};

const storage = globalThis.chrome?.storage?.local;
let memory = structuredClone(DEFAULT_SETTINGS);

export async function loadSettings() {
    if (!storage) return structuredClone(memory);
    const { settings } = await storage.get("settings");
    return {
        features: { ...DEFAULT_SETTINGS.features, ...settings?.features },
        trusted: settings?.trusted ?? [],
    };
}

async function save(change) {
    const current = await loadSettings();
    const next = { ...current, ...change, features: { ...current.features, ...change.features } };
    if (storage) await storage.set({ settings: next });
    else memory = next;
}

export async function setFeature(name, on) {
    await save({ features: { [name]: on } });
    return true;
}

export async function setTrusted(list) {
    await save({ trusted: list });
}

// True for an ending shared by many sites (com.vn, github.io); the background holds the suffix list
export async function isPublicSuffix(host) {
    if (!globalThis.chrome?.runtime?.sendMessage) return false;
    return (await chrome.runtime.sendMessage({ type: "suffix:check", host })) === true;
}
