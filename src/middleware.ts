import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { SESSION_COOKIE, adminFromCookie } from "@/lib/admin-session";

/**
 * The admin is for named people now.
 *
 * It used to be one shared password: whoever held it was "the admin", every action looked the same in any
 * log, and taking away one person's access meant changing it for everybody. A session now carries the person
 * VastuCartOne proved and the roles they hold, and this refuses anyone whose roles no longer allow it —
 * which takes effect the moment their session is next read, without a deploy.
 */
export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // The sign-in page and the sign-in endpoints must stay reachable without a session.
  if (pathname.startsWith("/admin/login") || pathname.startsWith("/api/auth/")) {
    return NextResponse.next();
  }

  if (await adminFromCookie(request.cookies.get(SESSION_COOKIE)?.value)) {
    return NextResponse.next();
  }

  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401, headers: { "Cache-Control": "no-store" } });
  }

  const loginUrl = request.nextUrl.clone();
  loginUrl.pathname = "/admin/login";
  loginUrl.search = pathname === "/admin" ? "" : `?returnTo=${encodeURIComponent(pathname)}`;
  return NextResponse.redirect(loginUrl);
}

export const config = {
  matcher: ["/admin/:path*", "/api/admin/:path*"],
};
