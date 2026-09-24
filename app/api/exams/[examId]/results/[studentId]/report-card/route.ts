import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSchoolContext } from "@/lib/auth/require-school-context";
import { canAccessClassReports } from "@/lib/reports/can-access-class-reports";
import { computeExamResults } from "@/lib/results/compute-exam-results";
import { generateSingleReportCardPdf } from "@/lib/pdf/report-card";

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
    include: { class: true },
  });

  if (!exam) {
    return NextResponse.json({ error: "Exam not found" }, { status: 404 });
  }

  const student = await prisma.student.findFirst({
    where: { id: studentId, schoolId: context.schoolId, classId: exam.classId },
    include: { stream: true },
  });

  if (!student) {
    return NextResponse.json(
      { error: "Student not found in this exam's class" },
      { status: 404 }
    );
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

  const result = results.find((r) => r.studentId === studentId);

  const pdfBuffer = await generateSingleReportCardPdf({
    schoolName: school.name,
    studentName: student.name,
    admissionNumber: student.admissionNumber,
    className: exam.class.name,
    streamName: student.stream.name,
    examName: exam.name,
    term: exam.term,
    academicYear: exam.academicYear,
    subjects:
      result?.scores.map((s) => ({
        subjectName: s.subjectName,
        score: s.score,
        competencyLevel: s.competencyLevel,
      })) ?? [],
    mean: result?.mean ?? null,
    rank: result?.rank ?? null,
    outOf: totalRanked,
  });

  return new NextResponse(new Uint8Array(pdfBuffer), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="report-card-${student.admissionNumber}.pdf"`,
    },
  });
}
