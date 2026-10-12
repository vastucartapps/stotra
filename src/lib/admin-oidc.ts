import { createRemoteJWKSet, jwtVerify } from "jose";
import { identityFromClaims, mayUseAdmin, type AdminIdentity } from "./admin-identity.ts";

/**
 * Signing in to the stotra admin through VastuCartOne.
 *
 * The same shape the other consoles use: the browser is sent to the identity service with a one-time
 * challenge, comes back with a code, and the server — never the browser — exchanges it. Nothing but a session
 * cookie reaches the page, and the session says who the person is rather than that they knew a password.
 */

export type Config = {
  issuer: string;
  clientId: string;
  clientSecret: string;
  publicUrl: string;
};

const REQUIRED = ["OIDC_ISSUER", "OIDC_CLIENT_ID", "OIDC_CLIENT_SECRET", "PUBLIC_URL"] as const;

export function loadOidcConfig(env: Record<string, string | undefined> = process.env): Config {
  const missing = REQUIRED.filter((k) => !env[k]?.trim());
  if (missing.length) throw new Error(`Sign-in is not configured: ${missing.join(", ")} not set`);
  if (!env.PUBLIC_URL!.startsWith("https://")) throw new Error("PUBLIC_URL must be https");
  return {
    issuer: env.OIDC_ISSUER!.replace(/\/+$/, ""),
    clientId: env.OIDC_CLIENT_ID!,
    clientSecret: env.OIDC_CLIENT_SECRET!,
    publicUrl: env.PUBLIC_URL!.replace(/\/+$/, ""),
  };
}

export type Discovery = {
  issuer: string;
  authorization_endpoint: string;
  token_endpoint: string;
  jwks_uri: string;
  end_session_endpoint?: string;
};

export async function discover(issuer: string, f: typeof fetch = fetch): Promise<Discovery> {
  const res = await f(`${issuer}/.well-known/openid-configuration`, { cache: "no-store" });
  if (!res.ok) throw new Error(`Identity service answered ${res.status}`);
  const d = (await res.json()) as Discovery;
  if (d.issuer !== issuer) throw new Error("Identity service issuer does not match the configured one");
  return d;
}

export class SignInError extends Error {
  constructor(
    public code: "token_exchange" | "token_invalid" | "nonce" | "not_allowed" | "no_email",
    message: string,
  ) {
    super(message);
  }
}

export function buildAuthUrl(
  d: Pick<Discovery, "authorization_endpoint">,
  cfg: Pick<Config, "clientId" | "publicUrl">,
  p: { state: string; nonce: string; challenge: string },
): string {
  const u = new URL(d.authorization_endpoint);
  u.search = new URLSearchParams({
    client_id: cfg.clientId,
    response_type: "code",
    scope: "openid profile email",
    redirect_uri: `${cfg.publicUrl}/api/auth/callback`,
    state: p.state,
    nonce: p.nonce,
    code_challenge: p.challenge,
    code_challenge_method: "S256",
  }).toString();
  return u.toString();
}

/** Exchanges the code and accepts the sign-in only if every check passes. */
export async function completeLogin(
  cfg: Config,
  disc: Discovery,
  input: { code: string; verifier: string; nonce: string },
  deps: { fetch?: typeof fetch; getKey?: Parameters<typeof jwtVerify>[1] } = {},
): Promise<{ who: AdminIdentity; idToken: string }> {
  const f = deps.fetch ?? fetch;
  const res = await f(disc.token_endpoint, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "authorization_code",
      code: input.code,
      redirect_uri: `${cfg.publicUrl}/api/auth/callback`,
      client_id: cfg.clientId,
      client_secret: cfg.clientSecret,
      code_verifier: input.verifier,
    }),
    cache: "no-store",
  });
  if (!res.ok) throw new SignInError("token_exchange", `Identity service answered ${res.status}`);
  const tok = (await res.json()) as { id_token?: string; access_token?: string };
  if (!tok.id_token || !tok.access_token) throw new SignInError("token_exchange", "The reply was incomplete");

  const getKey = deps.getKey ?? createRemoteJWKSet(new URL(disc.jwks_uri));
  let id: Record<string, unknown>;
  let access: Record<string, unknown>;
  try {
    // Who they are is in the identity token; what they may do is in the access token, which is where the
    // identity service puts a person's realm roles.
    id = (
      await jwtVerify(tok.id_token, getKey, { issuer: cfg.issuer, audience: cfg.clientId, algorithms: ["RS256"] })
    ).payload as Record<string, unknown>;
    access = (await jwtVerify(tok.access_token, getKey, { issuer: cfg.issuer, algorithms: ["RS256"] }))
      .payload as Record<string, unknown>;
  } catch (e) {
    throw new SignInError("token_invalid", e instanceof Error ? e.message : "A token failed verification");
  }

  if (id.nonce !== input.nonce) throw new SignInError("nonce", "That token was for a different sign-in");
  if (id.sub !== access.sub) throw new SignInError("token_invalid", "The two tokens describe different people");

  const who = identityFromClaims({ ...id, realm_access: access.realm_access });
  if (!who) throw new SignInError("no_email", "The identity service gave no verified address for this person");
  if (!mayUseAdmin(who.roles)) throw new SignInError("not_allowed", "This account may not edit the library");

  return { who, idToken: tok.id_token };
}
