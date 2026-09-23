import type { Role } from "@prisma/client";

export interface AuthContext {
  userId: string;
  schoolId: string | null;
  role: Role;
}

/**
 * Reads the auth context that `proxy.ts` attaches to protected requests
 * via `x-user-id` / `x-user-role` / `x-school-id` headers.
 */
export function getAuthContext(request: Request): AuthContext | null {
  const userId = request.headers.get("x-user-id");
  const role = request.headers.get("x-user-role") as Role | null;
  const schoolId = request.headers.get("x-school-id");

  if (!userId || !role) {
    return null;
  }

  return { userId, role, schoolId: schoolId || null };
}
