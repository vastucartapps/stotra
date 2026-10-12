import { createHmac, randomBytes, createHash } from "node:crypto";

/**
 * The short-lived state carried through a sign-in.
 *
 * Signed rather than stored: the server keeps nothing between sending someone to VastuCartOne and their
 * coming back. It is tamper-evident, and holds nothing secret — only the one-time values that tie the reply
 * to this particular sign-in.
 */

export const OIDC_COOKIE = "stotra_oidc";

const b64 = (b: Buffer | string) => Buffer.from(b).toString("base64url");

export function signValue(value: unknown, secret: string): string {
  const body = b64(JSON.stringify(value));
  return `${body}.${b64(createHmac("sha256", secret).update(body).digest())}`;
}

export function verifyValue<T>(signed: string, secret: string): T | null {
  if (!signed || signed.length > 4096) return null;
  const [body, sig, extra] = signed.split(".");
  if (!body || !sig || extra !== undefined) return null;
  const want = b64(createHmac("sha256", secret).update(body).digest());
  if (sig.length !== want.length) return null;
  let same = 0;
  for (let i = 0; i < sig.length; i++) same |= sig.charCodeAt(i) ^ want.charCodeAt(i);
  if (same !== 0) return null;
  try {
    return JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as T;
  } catch {
    return null;
  }
}

export function pkcePair() {
  const verifier = randomBytes(48).toString("base64url");
  return { verifier, challenge: createHash("sha256").update(verifier).digest("base64url") };
}

export const randomToken = () => randomBytes(24).toString("base64url");

export const oidcCookie = (value: unknown, secret: string) =>
  `${OIDC_COOKIE}=${encodeURIComponent(signValue(value, secret))}; Path=/api/auth; Max-Age=600; HttpOnly; Secure; SameSite=Lax`;
export const clearOidcCookie = `${OIDC_COOKIE}=; Path=/api/auth; Max-Age=0; HttpOnly; Secure; SameSite=Lax`;

export const readCookie = (req: Request, name: string) => {
  const m = (req.headers.get("cookie") ?? "").match(new RegExp(`(?:^|;\\s*)${name}=([^;]+)`));
  return m ? decodeURIComponent(m[1]) : null;
};
