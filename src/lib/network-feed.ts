/**
 * Server-side bridge to the VastuCart network catalog (products and consultations from the ads service).
 * The browser only ever talks to this site's own /api/n/* routes, so the service key and host stay on the server.
 * Without ECOSYSTEM_API_KEY it returns nothing and the page renders exactly as before.
 */
const BASE = (process.env.ECOSYSTEM_API_URL || "https://ads.vastucart.in/api/ecosystem-catalog").replace(/\/$/, "");
const KEY = process.env.ECOSYSTEM_API_KEY || "";

export const feedConfigured = (): boolean => KEY.length > 0;

async function call(path: string, init: RequestInit): Promise<Response | null> {
  if (!feedConfigured()) return null;
  try {
    return await fetch(`${BASE}${path}`, {
      ...init,
      headers: { ...(init.headers || {}), "x-publishable-api-key": KEY },
      signal: AbortSignal.timeout(4000),
    });
  } catch {
    return null;
  }
}

export async function readFeed(site: string, search: string): Promise<unknown> {
  const r = await call(`/${encodeURIComponent(site)}${search}`, { next: { revalidate: 60 } } as RequestInit);
  if (!r || !r.ok) return { site_id: null, placement: null, items: [] };
  return r.json();
}

export async function sendEvents(body: string): Promise<boolean> {
  const r = await call("/events", { method: "POST", headers: { "content-type": "application/json" }, body });
  return !!r && r.ok;
}
