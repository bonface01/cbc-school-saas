import { NextResponse } from "next/server";
import { getAuthContext, type AuthContext } from "./context";

export type SchoolScopedContext = AuthContext & { schoolId: string };

/**
 * Ensures the request carries a valid auth context (attached by proxy.ts)
 * that is tied to a specific school. SUPER_ADMIN accounts have no
 * schoolId and are rejected here since school-scoped resources have
 * nothing for them to scope to yet.
 */
export function requireSchoolContext(
  request: Request
): { context: SchoolScopedContext } | { response: NextResponse } {
  const context = getAuthContext(request);

  if (!context) {
    return {
      response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }

  if (!context.schoolId) {
    return {
      response: NextResponse.json(
        { error: "This action requires a school-scoped account" },
        { status: 403 }
      ),
    };
  }

  return { context: { ...context, schoolId: context.schoolId } };
}
