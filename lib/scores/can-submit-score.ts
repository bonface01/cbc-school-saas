import { prisma } from "@/lib/prisma";
import type { SchoolScopedContext } from "@/lib/auth/require-school-context";

/**
 * SCHOOL_ADMIN and HOD can submit any score in their school. A TEACHER
 * can only submit for a subject+class they're actually assigned to via
 * TeacherAssignment.
 */
export async function canSubmitScore(
  context: SchoolScopedContext,
  subjectId: string,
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
      subjectId,
      classId,
      schoolId: context.schoolId,
    },
  });

  return assignment !== null;
}
