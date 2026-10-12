import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { SESSION_COOKIE, adminFromCookie } from "@/lib/admin-session";
import type { AdminIdentity } from "@/lib/admin-identity";

/**
 * Guard for admin route handlers. The middleware already blocks these paths; checking again here means a
 * future change to the middleware matcher cannot silently expose the API.
 *
 * Returns the person when they may be here, so a handler can record who did what — which a shared password
 * never allowed.
 */
export async function requireAdmin(): Promise<{ who: AdminIdentity } | NextResponse> {
  const store = await cookies();
  const who = await adminFromCookie(store.get(SESSION_COOKIE)?.value);
  if (who) return { who };
  return NextResponse.json({ error: "Unauthorized" }, { status: 401, headers: { "Cache-Control": "no-store" } });
}
