import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSchoolContext } from "@/lib/auth/require-school-context";
import { requireRole } from "@/lib/auth/rbac";
import { GRADED_GRADE_BANDS } from "@/lib/grading";

export async function GET(request: Request) {
  const auth = requireSchoolContext(request);
  if ("response" in auth) return auth.response;
  const { context } = auth;

  const denied = requireRole(context, ["TEACHER"]);
  if (denied) return denied;

  const assignments = await prisma.teacherAssignment.findMany({
    where: { schoolId: context.schoolId, userId: context.userId },
    include: {
      subject: { select: { id: true, name: true } },
      class: { select: { id: true, name: true, gradeBand: true } },
    },
    orderBy: { createdAt: "asc" },
  });

  if (assignments.length === 0) {
    return NextResponse.json({ assignments: [] });
  }

  const classIds = [...new Set(assignments.map((a) => a.classId))];
  const subjectIds = [...new Set(assignments.map((a) => a.subjectId))];

  const [exams, activeStudents] = await Promise.all([
    prisma.exam.findMany({
      where: { schoolId: context.schoolId, classId: { in: classIds } },
    }),
    prisma.student.findMany({
      where: { schoolId: context.schoolId, classId: { in: classIds }, isActive: true },
      select: { classId: true },
    }),
  ]);

  const examIds = exams.map((e) => e.id);

  const scores = await prisma.score.findMany({
    where: { schoolId: context.schoolId, examId: { in: examIds }, subjectId: { in: subjectIds } },
    select: { examId: true, subjectId: true },
  });

  const examsByClassId = new Map<string, typeof exams>();
  for (const exam of exams) {
    const list = examsByClassId.get(exam.classId) ?? [];
    list.push(exam);
    examsByClassId.set(exam.classId, list);
  }

  const activeStudentCountByClassId = new Map<string, number>();
  for (const student of activeStudents) {
    activeStudentCountByClassId.set(
      student.classId,
      (activeStudentCountByClassId.get(student.classId) ?? 0) + 1
    );
  }

  // Number of scores already submitted for a given exam+subject — compared
  // against the class's active student count to tell "not started" and
  // "partially scored" apart from "fully scored", both of which count as
  // pending.
  const scoreCountByExamAndSubject = new Map<string, number>();
  for (const score of scores) {
    const key = `${score.examId}:${score.subjectId}`;
    scoreCountByExamAndSubject.set(key, (scoreCountByExamAndSubject.get(key) ?? 0) + 1);
  }

  const shaped = assignments.map((assignment) => {
    const isGradedBand = GRADED_GRADE_BANDS.includes(assignment.class.gradeBand);
    const activeStudentCount = activeStudentCountByClassId.get(assignment.classId) ?? 0;
    const examsForClass = examsByClassId.get(assignment.classId) ?? [];

    const pendingExamCount =
      isGradedBand && activeStudentCount > 0
        ? examsForClass.filter((exam) => {
            const key = `${exam.id}:${assignment.subjectId}`;
            const scoreCount = scoreCountByExamAndSubject.get(key) ?? 0;
            return scoreCount < activeStudentCount;
          }).length
        : 0;

    return {
      id: assignment.id,
      classId: assignment.classId,
      className: assignment.class.name,
      subjectId: assignment.subjectId,
      subjectName: assignment.subject.name,
      isGradedBand,
      pendingExamCount,
    };
  });

  return NextResponse.json({ assignments: shaped });
}
