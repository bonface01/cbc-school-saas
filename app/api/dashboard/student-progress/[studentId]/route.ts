import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSchoolContext } from "@/lib/auth/require-school-context";

interface ExamMeanEntry {
  examId: string;
  examName: string;
  term: string;
  academicYear: number;
  mean: number;
}

interface SubjectTrendEntry {
  examId: string;
  examName: string;
  score: number;
  competencyLevel: string | null;
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ studentId: string }> }
) {
  const auth = requireSchoolContext(request);
  if ("response" in auth) return auth.response;
  const { context } = auth;

  const { studentId } = await params;

  const student = await prisma.student.findFirst({
    where: { id: studentId, schoolId: context.schoolId },
  });

  if (!student) {
    return NextResponse.json({ error: "Student not found" }, { status: 404 });
  }

  // "This year" = server's current calendar year (no stored
  // current-term/year setting exists on School).
  const academicYear = new Date().getFullYear();

  const scores = await prisma.score.findMany({
    where: {
      studentId,
      schoolId: context.schoolId,
      exam: { academicYear },
    },
    include: { exam: true, subject: true },
    orderBy: { exam: { createdAt: "asc" } },
  });

  const examOrder: string[] = [];
  const examMeta = new Map<
    string,
    { examName: string; term: string; academicYear: number; scores: number[] }
  >();
  const bySubject = new Map<
    string,
    { subjectName: string; entries: SubjectTrendEntry[] }
  >();

  for (const score of scores) {
    if (!examMeta.has(score.examId)) {
      examOrder.push(score.examId);
      examMeta.set(score.examId, {
        examName: score.exam.name,
        term: score.exam.term,
        academicYear: score.exam.academicYear,
        scores: [],
      });
    }
    examMeta.get(score.examId)!.scores.push(score.score);

    const subjectEntry = bySubject.get(score.subjectId) ?? {
      subjectName: score.subject.name,
      entries: [],
    };
    subjectEntry.entries.push({
      examId: score.examId,
      examName: score.exam.name,
      score: score.score,
      competencyLevel: score.competencyLevel,
    });
    bySubject.set(score.subjectId, subjectEntry);
  }

  const overallTrend: ExamMeanEntry[] = examOrder.map((examId) => {
    const meta = examMeta.get(examId)!;
    return {
      examId,
      examName: meta.examName,
      term: meta.term,
      academicYear: meta.academicYear,
      mean: Number(
        (meta.scores.reduce((sum, s) => sum + s, 0) / meta.scores.length).toFixed(2)
      ),
    };
  });

  // A "trend" needs more than one data point to mean anything.
  const subjectTrends =
    overallTrend.length > 1
      ? Array.from(bySubject.entries()).map(([subjectId, v]) => ({
          subjectId,
          subjectName: v.subjectName,
          entries: v.entries,
        }))
      : null;

  return NextResponse.json({
    studentId: student.id,
    studentName: student.name,
    admissionNumber: student.admissionNumber,
    academicYear,
    overallTrend,
    subjectTrends,
  });
}
