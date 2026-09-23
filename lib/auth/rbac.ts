import { NextResponse } from "next/server";
import type { Role } from "@prisma/client";
import type { AuthContext } from "./context";

export function hasRole(
  context: AuthContext | null,
  allowedRoles: Role[]
): boolean {
  return context !== null && allowedRoles.includes(context.role);
}

/**
 * Use inside a route handler after getAuthContext():
 *
 *   const denied = requireRole(context, ["SCHOOL_ADMIN"]);
 *   if (denied) return denied;
 */
export function requireRole(
  context: AuthContext | null,
  allowedRoles: Role[]
): NextResponse | null {
  if (!hasRole(context, allowedRoles)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  return null;
}
