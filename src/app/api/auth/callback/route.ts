import { completeLogin, discover, loadOidcConfig, SignInError } from "@/lib/admin-oidc";
import { OIDC_COOKIE, clearOidcCookie, readCookie, verifyValue } from "@/lib/admin-oidc-cookies";
import { SESSION_COOKIE, SESSION_TTL_SECONDS, createSessionToken, getSessionSecret } from "@/lib/admin-session";
import { safeReturnTo } from "@/lib/admin-identity";
import { timingSafeEqual } from "node:crypto";

export const runtime = "nodejs";

const fail = (publicUrl: string, code: string) => {
  const h = new Headers({ location: `${publicUrl}/admin/login?error=${code}`, "cache-control": "no-store" });
  h.append("set-cookie", clearOidcCookie);
  return new Response(null, { status: 302, headers: h });
};

export async function GET(req: Request): Promise<Response> {
  let cfg;
  const secret = getSessionSecret();
  try {
    cfg = loadOidcConfig();
    if (!secret) throw new Error("ADMIN_SESSION_SECRET is not set");
  } catch {
    return Response.redirect(new URL("/admin/login?error=config", req.url), 302);
  }

  const q = new URL(req.url).searchParams;
  if (q.get("error")) return fail(cfg.publicUrl, "failed");

  const saved = verifyValue<{ state: string; nonce: string; verifier: string; returnTo: string; t: number }>(
    readCookie(req, OIDC_COOKIE) ?? "",
    secret,
  );
  const state = q.get("state") ?? "";
  const code = q.get("code") ?? "";
  const a = Buffer.from(state);
  const b = Buffer.from(saved?.state ?? "");
  if (!saved || !code || a.length !== b.length || !timingSafeEqual(a, b) || Date.now() - saved.t > 10 * 60 * 1000) {
    return fail(cfg.publicUrl, "failed");
  }

  try {
    const disc = await discover(cfg.issuer);
    const { who } = await completeLogin(cfg, disc, { code, verifier: saved.verifier, nonce: saved.nonce });
    const h = new Headers({
      location: `${cfg.publicUrl}${safeReturnTo(saved.returnTo)}`,
      "cache-control": "no-store",
    });
    h.append(
      "set-cookie",
      `${SESSION_COOKIE}=${await createSessionToken(secret, who)}; Path=/; Max-Age=${SESSION_TTL_SECONDS}; HttpOnly; Secure; SameSite=Lax`,
    );
    h.append("set-cookie", clearOidcCookie);
    return new Response(null, { status: 302, headers: h });
  } catch (e) {
    // The reason goes to the server log only: never to the browser, and never a token.
    console.error("[auth] sign-in refused:", e instanceof SignInError ? `${e.code}: ${e.message}` : e);
    return fail(cfg.publicUrl, e instanceof SignInError && e.code === "not_allowed" ? "no_access" : "failed");
  }
}
