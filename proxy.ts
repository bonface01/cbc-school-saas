import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { AUTH_COOKIE_NAME } from "@/lib/auth/jwt";
import { getSessionFromToken } from "@/lib/auth/get-session";

const PUBLIC_API_ROUTES = [
  "/api/schools/register",
  "/api/auth/login",
  "/api/auth/logout",
];

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (PUBLIC_API_ROUTES.includes(pathname)) {
    return NextResponse.next();
  }

  // Browser pages authenticate via the httpOnly cookie set on login;
  // non-browser API clients (scripts, tests, future integrations) can
  // still use a Bearer token. Header takes precedence when both are
  // present.
  const authHeader = request.headers.get("authorization");
  const headerToken = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null;
  const cookieToken = request.cookies.get(AUTH_COOKIE_NAME)?.value ?? null;
  const token = headerToken ?? cookieToken;

  // getSessionFromToken re-checks current DB state (isActive,
  // role/schoolId) on every request — this is what makes deactivation
  // actually revoke access immediately instead of waiting out the
  // JWT's remaining lifetime, and what keeps a role change from being
  // stuck at whatever the token said when it was issued.
  const session = await getSessionFromToken(token);

  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-user-id", session.userId);
  requestHeaders.set("x-user-role", session.role);
  requestHeaders.set("x-school-id", session.schoolId ?? "");

  return NextResponse.next({
    request: { headers: requestHeaders },
  });
}

export const config = {
  matcher: "/api/:path*",
};
