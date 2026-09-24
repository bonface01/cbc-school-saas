import { prisma } from "@/lib/prisma";
import { verifyAuthToken } from "./jwt";
import type { AuthContext } from "./context";

/**
 * Verifies a JWT and re-checks current DB state (isActive, current
 * role/schoolId) in one place, so proxy.ts (per-request auth) and any
 * Server Component that needs to gate access (e.g. the protected
 * layout, reading the cookie directly) share the exact same rule for
 * what counts as a valid session. Never trust the token's role/schoolId
 * alone — always re-derive from the DB so deactivation/role changes
 * take effect immediately.
 */
export async function getSessionFromToken(
  token: string | null
): Promise<AuthContext | null> {
  if (!token) return null;

  const payload = verifyAuthToken(token);
  if (!payload) return null;

  const user = await prisma.user.findUnique({
    where: { id: payload.userId },
    select: { isActive: true, role: true, schoolId: true },
  });

  if (!user || !user.isActive) return null;

  return { userId: payload.userId, role: user.role, schoolId: user.schoolId };
}
