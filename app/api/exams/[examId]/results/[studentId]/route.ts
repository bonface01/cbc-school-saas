import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSchoolContext } from "@/lib/auth/require-school-context";
import { computeExamResults } from "@/lib/results/compute-exam-results";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ examId: string; studentId: string }> }
) {
  const auth = requireSchoolContext(request);
  if ("response" in auth) return auth.response;
  const { context } = auth;

  const { examId, studentId } = await params;

  const exam = await prisma.exam.findFirst({
    where: { id: examId, schoolId: context.schoolId },
  });

  if (!exam) {
    return NextResponse.json({ error: "Exam not found" }, { status: 404 });
  }

  const student = await prisma.student.findFirst({
    where: { id: studentId, schoolId: context.schoolId, classId: exam.classId },
  });

  if (!student) {
    return NextResponse.json(
      { error: "Student not found in this exam's class" },
      { status: 404 }
    );
  }

  const { results, totalRanked } = await computeExamResults(
    context.schoolId,
    examId,
    exam.classId
  );

  const result = results.find((r) => r.studentId === studentId);

  return NextResponse.json({
    examId,
    student: result,
    outOf: totalRanked,
  });
}
