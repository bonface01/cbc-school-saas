import { prisma } from "@/lib/prisma";
import type { SchoolScopedContext } from "@/lib/auth/require-school-context";

/**
 * SCHOOL_ADMIN and HOD can generate report cards for any class in their
 * school. A TEACHER can only generate them for a class they're actually
 * assigned to (any subject — unlike score submission, this isn't
 * subject-specific: a class teacher printing report cards needs every
 * student's full slate, not just their own subject).
 */
export async function canAccessClassReports(
  context: SchoolScopedContext,
  classId: string
): Promise<boolean> {
  if (context.role === "SCHOOL_ADMIN" || context.role === "HOD") {
    return true;
  }

  if (context.role !== "TEACHER") {
    return false;
  }

  const assignment = await prisma.teacherAssignment.findFirst({
    where: {
      userId: context.userId,
      classId,
      schoolId: context.schoolId,
    },
  });

  return assignment !== null;
}
