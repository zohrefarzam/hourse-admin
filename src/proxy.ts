import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifyToken } from "@/lib/session";

/**
 * Temporary access gate: signed session cookie issued by /login, checked against
 * ADMIN_USERNAME / ADMIN_PASSWORD. Fails closed. Replace with real SSO before production.
 */
export async function proxy(req: NextRequest) {
  if (await verifyToken(req.cookies.get(SESSION_COOKIE)?.value)) return NextResponse.next();

  if (req.nextUrl.pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "ورود به حساب لازم است" }, { status: 401 });
  }
  return NextResponse.redirect(new URL("/login", req.url));
}

export const config = { matcher: ["/admin/:path*", "/api/:path*"] };
