import { NextResponse } from "next/server";
import type { Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireSchoolContext } from "@/lib/auth/require-school-context";

const STAFF_ROLES: Role[] = ["TEACHER", "HOD"];

export async function GET(request: Request) {
  const auth = requireSchoolContext(request);
  if ("response" in auth) return auth.response;
  const { context } = auth;

  // There's no stored "current term/year" setting on School, so "this
  // year" is the server's current calendar year, matched against
  // Exam.academicYear.
  const academicYear = new Date().getFullYear();

  const [totalStudents, totalClasses, totalStaff, examsThisYear] = await Promise.all([
    prisma.student.count({
      where: { schoolId: context.schoolId, isActive: true },
    }),
    prisma.class.count({ where: { schoolId: context.schoolId } }),
    prisma.user.count({
      where: {
        schoolId: context.schoolId,
        role: { in: STAFF_ROLES },
        isActive: true,
      },
    }),
    prisma.exam.count({
      where: { schoolId: context.schoolId, academicYear },
    }),
  ]);

  return NextResponse.json({
    totalStudents,
    totalClasses,
    totalStaff,
    academicYear,
    examsThisYear,
  });
}
