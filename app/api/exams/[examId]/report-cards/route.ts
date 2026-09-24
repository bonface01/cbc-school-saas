import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSchoolContext } from "@/lib/auth/require-school-context";
import { canAccessClassReports } from "@/lib/reports/can-access-class-reports";
import { computeExamResults } from "@/lib/results/compute-exam-results";
import { generateBulkReportCardsPdf, type ReportCardData } from "@/lib/pdf/report-card";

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
    include: { class: true },
  });

  if (!exam) {
    return NextResponse.json({ error: "Exam not found" }, { status: 404 });
  }

  const allowed = await canAccessClassReports(context, exam.classId);
  if (!allowed) {
    return NextResponse.json(
      { error: "You are not assigned to this class" },
      { status: 403 }
    );
  }

  const [school, { results, totalRanked }] = await Promise.all([
    prisma.school.findUniqueOrThrow({ where: { id: context.schoolId } }),
    computeExamResults(context.schoolId, examId, exam.classId),
  ]);

  const students = await prisma.student.findMany({
    where: { id: { in: results.map((r) => r.studentId) } },
    include: { stream: true },
  });
  const streamNameByStudentId = new Map(students.map((s) => [s.id, s.stream.name]));

  const reportCards: ReportCardData[] = results.map((result) => ({
    schoolName: school.name,
    studentName: result.studentName,
    admissionNumber: result.admissionNumber,
    className: exam.class.name,
    streamName: streamNameByStudentId.get(result.studentId) ?? "-",
    examName: exam.name,
    term: exam.term,
    academicYear: exam.academicYear,
    subjects: result.scores.map((s) => ({
      subjectName: s.subjectName,
      score: s.score,
      competencyLevel: s.competencyLevel,
    })),
    mean: result.mean,
    rank: result.rank,
    outOf: totalRanked,
  }));

  const pdfBuffer = await generateBulkReportCardsPdf(reportCards);

  const safeClassName = exam.class.name.replace(/\s+/g, "-");
  const safeExamName = exam.name.replace(/\s+/g, "-");

  return new NextResponse(new Uint8Array(pdfBuffer), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="report-cards-${safeClassName}-${safeExamName}.pdf"`,
    },
  });
}
