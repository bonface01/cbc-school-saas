import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { verifyAuthToken } from "@/lib/auth/jwt";
import { prisma } from "@/lib/prisma";

const PUBLIC_API_ROUTES = ["/api/schools/register", "/api/auth/login"];

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (PUBLIC_API_ROUTES.includes(pathname)) {
    return NextResponse.next();
  }

  const authHeader = request.headers.get("authorization");
  const token = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null;

  if (!token) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const payload = verifyAuthToken(token);

  if (!payload) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Re-check current DB state on every request (Proxy defaults to the
  // Node.js runtime in Next 16, so this is a plain Prisma query, not an
  // edge-incompatible one). This is what makes deactivation actually
  // revoke access immediately instead of waiting out the JWT's
  // remaining lifetime. Also use the fresh role/schoolId here rather
  // than the token's, so a role change takes effect immediately too.
  const user = await prisma.user.findUnique({
    where: { id: payload.userId },
    select: { isActive: true, role: true, schoolId: true },
  });

  if (!user || !user.isActive) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-user-id", payload.userId);
  requestHeaders.set("x-user-role", user.role);
  requestHeaders.set("x-school-id", user.schoolId ?? "");

  return NextResponse.next({
    request: { headers: requestHeaders },
  });
}

export const config = {
  matcher: "/api/:path*",
};
