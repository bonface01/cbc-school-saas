import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireSchoolContext } from "@/lib/auth/require-school-context";
import { isNonEmptyString } from "@/lib/validation";
import { canSubmitScore } from "@/lib/scores/can-submit-score";
import { computeCompetencyLevel, GRADED_GRADE_BANDS } from "@/lib/grading";

const MIN_SCORE = 0;
const MAX_SCORE = 100;

interface SubmitScoreBody {
  studentId?: string;
  subjectId?: string;
  score?: number;
}

function isValidScore(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isFinite(value) &&
    value >= MIN_SCORE &&
    value <= MAX_SCORE
  );
}

export async function POST(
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

  let body: SubmitScoreBody;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const { studentId, subjectId, score } = body;

  if (!isNonEmptyString(studentId) || !isNonEmptyString(subjectId)) {
    return NextResponse.json(
      { error: "studentId and subjectId are required" },
      { status: 400 }
    );
  }

  if (!isValidScore(score)) {
    return NextResponse.json(
      { error: `score must be a number between ${MIN_SCORE} and ${MAX_SCORE}` },
      { status: 400 }
    );
  }

  const student = await prisma.student.findFirst({
    where: { id: studentId, schoolId: context.schoolId, classId: exam.classId },
  });

  if (!student) {
    return NextResponse.json(
      { error: "studentId does not belong to this exam's class" },
      { status: 400 }
    );
  }

  const subject = await prisma.subject.findFirst({
    where: { id: subjectId, schoolId: context.schoolId },
  });

  if (!subject) {
    return NextResponse.json(
      { error: "subjectId does not refer to a subject in this school" },
      { status: 400 }
    );
  }

  // Use the exam's class gradeBand, not a per-student value — student is
  // already confirmed to be enrolled in exam.classId above, so this is
  // guaranteed to be the student's actual current gradeBand and can
  // never be stale (there's no denormalized gradeBand on Student to
  // drift out of sync in the first place).
  if (subject.gradeBand !== exam.class.gradeBand) {
    return NextResponse.json(
      { error: "subject is not valid for this student's gradeBand" },
      { status: 400 }
    );
  }

  const allowed = await canSubmitScore(context, subjectId, exam.classId);
  if (!allowed) {
    return NextResponse.json(
      { error: "You are not assigned to teach this subject for this class" },
      { status: 403 }
    );
  }

  if (!GRADED_GRADE_BANDS.includes(exam.class.gradeBand)) {
    return NextResponse.json(
      {
        error: `Scoring is not yet supported for the ${exam.class.gradeBand} grade band`,
      },
      { status: 400 }
    );
  }

  const competencyLevel = computeCompetencyLevel(exam.class.gradeBand, score);

  try {
    const createdScore = await prisma.score.create({
      data: {
        schoolId: context.schoolId,
        studentId,
        subjectId,
        examId,
        score,
        competencyLevel,
      },
    });

    return NextResponse.json({ score: createdScore }, { status: 201 });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return NextResponse.json(
        {
          error:
            "A score already exists for this student, subject, and exam — use PATCH to correct it",
        },
        { status: 409 }
      );
    }

    throw error;
  }
}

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

  const url = new URL(request.url);
  const studentId = url.searchParams.get("studentId");
  const subjectId = url.searchParams.get("subjectId");

  const where: Prisma.ScoreWhereInput = {
    examId,
    schoolId: context.schoolId,
  };

  if (studentId !== null) where.studentId = studentId;
  if (subjectId !== null) where.subjectId = subjectId;

  const scores = await prisma.score.findMany({
    where,
    orderBy: { createdAt: "asc" },
  });

  return NextResponse.json({ scores });
}
