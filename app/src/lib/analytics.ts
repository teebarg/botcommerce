import { baseURL } from "@/utils/api";

const ENDPOINT = "/analytics/event";

export function track(event: string, meta: Record<string, unknown> = {}) {
    const payload = JSON.stringify({
        event,
        meta,
        url: window.location.pathname,
        ts: new Date().toISOString(),
    });

    try {
        const sent = navigator.sendBeacon?.(`${baseURL}/api${ENDPOINT}`, new Blob([payload], { type: "application/json" }));

        if (!sent) {
            fetch(`${baseURL}/api${ENDPOINT}`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: payload,
                keepalive: true,
            });
        }
    } catch { }
}

const SEEN_PREFIX = "col:";

/**
 * /collections funnel: each step counts once per tab session, and later steps only
 * count for visitors who actually landed on /collections.
 */
export function trackCollections(event: string) {
    try {
        if (event !== "col_viewed" && !sessionStorage.getItem(`${SEEN_PREFIX}col_viewed`)) return;
        if (sessionStorage.getItem(SEEN_PREFIX + event)) return;
        sessionStorage.setItem(SEEN_PREFIX + event, "1");
    } catch {
        return; // storage blocked: skip rather than inflate the counts
    }
    track(event);
}