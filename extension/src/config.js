// Where the extension's server runs. Local during development (python -m uvicorn app.main:app);
// the real address replaces it when the server is deployed. Must match host_permissions in the manifest.
export const API = "http://127.0.0.1:8000";
