import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSchoolContext } from "@/lib/auth/require-school-context";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ classId: string }> }
) {
  const auth = requireSchoolContext(request);
  if ("response" in auth) return auth.response;
  const { context } = auth;

  const { classId } = await params;

  const schoolClass = await prisma.class.findFirst({
    where: { id: classId, schoolId: context.schoolId },
  });

  if (!schoolClass) {
    return NextResponse.json({ error: "Class not found" }, { status: 404 });
  }

  // "This year" = server's current calendar year, matched against
  // Exam.academicYear (there's no stored current-term/year setting).
  const academicYear = new Date().getFullYear();

  const examsThisYear = await prisma.exam.findMany({
    where: { classId, schoolId: context.schoolId, academicYear },
    orderBy: { createdAt: "asc" },
  });

  const meanTrend = await Promise.all(
    examsThisYear.map(async (exam) => {
      const agg = await prisma.score.aggregate({
        where: { examId: exam.id, schoolId: context.schoolId },
        _avg: { score: true },
      });

      return {
        examId: exam.id,
        examName: exam.name,
        term: exam.term,
        classMean:
          agg._avg.score !== null ? Number(agg._avg.score.toFixed(2)) : null,
      };
    })
  );

  // Most recent exam overall for this class — deliberately not limited
  // to "this year", so there's still a usable snapshot even before any
  // exam has been sat in the current year.
  const mostRecentExam = await prisma.exam.findFirst({
    where: { classId, schoolId: context.schoolId },
    orderBy: { createdAt: "desc" },
  });

  let subjectMeans: Array<{
    subjectId: string;
    subjectName: string;
    meanScore: number;
  }> = [];
  const competencyBandCounts: Record<string, number> = {};

  if (mostRecentExam) {
    const scores = await prisma.score.findMany({
      where: { examId: mostRecentExam.id, schoolId: context.schoolId },
      include: { subject: true },
    });

    const bySubject = new Map<
      string,
      { subjectName: string; total: number; count: number }
    >();

    for (const score of scores) {
      const entry = bySubject.get(score.subjectId) ?? {
        subjectName: score.subject.name,
        total: 0,
        count: 0,
      };
      entry.total += score.score;
      entry.count += 1;
      bySubject.set(score.subjectId, entry);

      const level = score.competencyLevel ?? "UNGRADED";
      competencyBandCounts[level] = (competencyBandCounts[level] ?? 0) + 1;
    }

    subjectMeans = Array.from(bySubject.entries()).map(([subjectId, v]) => ({
      subjectId,
      subjectName: v.subjectName,
      meanScore: Number((v.total / v.count).toFixed(2)),
    }));
  }

  return NextResponse.json({
    classId,
    className: schoolClass.name,
    academicYear,
    meanTrend,
    mostRecentExam: mostRecentExam
      ? {
          examId: mostRecentExam.id,
          examName: mostRecentExam.name,
          term: mostRecentExam.term,
          academicYear: mostRecentExam.academicYear,
        }
      : null,
    subjectMeans,
    competencyBandCounts,
  });
}
