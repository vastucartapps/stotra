/**
 * Who is signed in to the stotra admin, and whether they may be.
 *
 * The admin used to be one shared password: anyone holding it was "the admin", every action looked the same
 * in any log, and removing someone's access meant changing it for everybody. Sign-in now goes through
 * VastuCartOne like the rest of the ecosystem, so a session carries a person and the roles they hold, and an
 * account can be taken away without disturbing anyone else.
 *
 * Kept free of Node APIs: the guard runs in middleware, at the edge, where only Web Crypto exists.
 */

export type AdminIdentity = { sub: string; email: string; name: string; roles: string[] }

/** Who may edit this library. An administrator, or someone whose job is the words themselves. */
export const ALLOWED_ROLES = ["admin", "content_editor"] as const

export function rolesFromClaims(claims: Record<string, unknown> | null | undefined): string[] {
  const r = (claims?.realm_access as { roles?: unknown } | undefined)?.roles
  return Array.isArray(r) ? r.filter((x): x is string => typeof x === "string") : []
}

/** An allow-list: a role invented later gets nothing here until somebody decides it belongs. */
export function mayUseAdmin(roles: string[] | null | undefined): boolean {
  return Array.isArray(roles) && roles.some((r) => (ALLOWED_ROLES as readonly string[]).includes(r))
}

export function identityFromClaims(claims: Record<string, unknown> | null | undefined): AdminIdentity | null {
  const sub = typeof claims?.sub === "string" ? claims.sub : ""
  const email = typeof claims?.email === "string" ? claims.email : ""
  if (!sub || !email) return null
  const name = typeof claims?.name === "string" && claims.name.trim() ? claims.name.trim() : email
  return { sub, email, name, roles: rolesFromClaims(claims) }
}

/** Only same-site paths: never a full URL, a protocol-relative one, or anything encoded to look like one. */
export function safeReturnTo(v: string | null | undefined): string {
  if (!v || !v.startsWith("/") || v.startsWith("//") || v.includes("\\") || /%2f|%5c/i.test(v)) return "/admin"
  return v
}
