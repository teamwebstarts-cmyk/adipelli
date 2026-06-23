// API Base URL configuration.
//
// Resolution order (first non-empty wins):
//   1. VITE_API_BASE_URL (set in apps/web-admin/.env.local for personal overrides)
//   2. VITE_BACKEND_URL  (alias, also read from .env.local)
//   3. window.location.hostname (auto-detects the dev machine's LAN IP when
//      you open the admin from another device on the same network, e.g.
//      http://10.93.218.60:5173 — no env edit needed).
//   4. localhost (final fallback so it works out-of-the-box for everyone).
//
// Result is normalized to ".../api/v1/" so axios calls work whether the env
// value includes the suffix or not. Never hard-code a LAN IP here — different
// developers have different IPs.

const DEFAULT_API_PATH = "/api/v1/";

function normalize(value: string): string {
    const trimmed = (value || "").trim().replace(/\/+$/, "");
    if (!trimmed) return `http://localhost:8000${DEFAULT_API_PATH}`;
    if (/\/api\/v1$/i.test(trimmed)) return `${trimmed}/`;
    if (/\/api\/v1\/?$/i.test(trimmed)) return trimmed.endsWith("/") ? trimmed : `${trimmed}/`;
    return `${trimmed}${DEFAULT_API_PATH}`;
}

function detectHostname(): string | null {
    if (typeof window === "undefined") return null;
    const host = window.location?.hostname;
    if (!host || host === "localhost" || host === "127.0.0.1") return null;
    return host;
}

function getApiBaseUrl(): string {
    const envUrl =
        import.meta.env.VITE_API_BASE_URL ||
        import.meta.env.VITE_BACKEND_URL ||
        "";
    if (envUrl && String(envUrl).trim()) {
        return normalize(envUrl);
    }
    const host = detectHostname();
    if (host) {
        return normalize(`http://${host}:8000`);
    }
    return `http://localhost:8000${DEFAULT_API_PATH}`;
}

/** Resolved per call so LAN hostname / env overrides work after module load. */
export { getApiBaseUrl };
