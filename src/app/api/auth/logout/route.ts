import { SESSION_COOKIE } from "@/lib/admin-session";
import { discover, loadOidcConfig } from "@/lib/admin-oidc";

export const runtime = "nodejs";

/** Ends the session here, and at VastuCartOne too, so signing out means signed out. */
export async function POST(req: Request): Promise<Response> {
  let logoutUrl = "/admin/login";
  try {
    const cfg = loadOidcConfig();
    const disc = await discover(cfg.issuer);
    if (disc.end_session_endpoint) {
      const u = new URL(disc.end_session_endpoint);
      u.search = new URLSearchParams({
        client_id: cfg.clientId,
        post_logout_redirect_uri: `${cfg.publicUrl}/admin/login`,
      }).toString();
      logoutUrl = u.toString();
    }
  } catch {
    /* fall back to the local sign-in page */
  }
  const h = new Headers({ "cache-control": "no-store", "content-type": "application/json" });
  h.append("set-cookie", `${SESSION_COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax`);
  return new Response(JSON.stringify({ ok: true, logoutUrl }), { headers: h });
}

export { POST as DELETE };
