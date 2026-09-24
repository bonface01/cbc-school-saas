import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSchoolContext } from "@/lib/auth/require-school-context";
import { computeExamResults } from "@/lib/results/compute-exam-results";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ examId: string }> }
) {
  const auth = requireSchoolContext(request);
  if ("response" in auth) return auth.response;
  const { context } = auth;

  const { examId } = await params;

  const exam = await prisma.exam.findFirst({
    where: { id: examId, schoolId: context.schoolId },
  });

  if (!exam) {
    return NextResponse.json({ error: "Exam not found" }, { status: 404 });
  }

  const { results, totalRanked } = await computeExamResults(
    context.schoolId,
    examId,
    exam.classId
  );

  return NextResponse.json({ examId, classId: exam.classId, totalRanked, results });
}
