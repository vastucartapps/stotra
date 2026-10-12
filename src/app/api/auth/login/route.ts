import { buildAuthUrl, discover, loadOidcConfig } from "@/lib/admin-oidc";
import { oidcCookie, pkcePair, randomToken } from "@/lib/admin-oidc-cookies";
import { getSessionSecret } from "@/lib/admin-session";
import { safeReturnTo } from "@/lib/admin-identity";

export const runtime = "nodejs";

/** Sends the person to VastuCartOne. Nothing is stored here; the one-time values ride in a signed cookie. */
export async function GET(req: Request): Promise<Response> {
  let cfg;
  const secret = getSessionSecret();
  try {
    cfg = loadOidcConfig();
    if (!secret) throw new Error("ADMIN_SESSION_SECRET is not set");
  } catch {
    return Response.redirect(new URL("/admin/login?error=config", req.url), 302);
  }

  const { verifier, challenge } = pkcePair();
  const state = randomToken();
  const nonce = randomToken();
  const returnTo = safeReturnTo(new URL(req.url).searchParams.get("returnTo"));

  const disc = await discover(cfg.issuer);
  const h = new Headers({
    location: buildAuthUrl(disc, cfg, { state, nonce, challenge }),
    "cache-control": "no-store",
  });
  h.append("set-cookie", oidcCookie({ state, nonce, verifier, returnTo, t: Date.now() }, secret));
  return new Response(null, { status: 302, headers: h });
}
