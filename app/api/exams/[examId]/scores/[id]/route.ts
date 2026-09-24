import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSchoolContext } from "@/lib/auth/require-school-context";
import { canSubmitScore } from "@/lib/scores/can-submit-score";
import { computeCompetencyLevel, GRADED_GRADE_BANDS } from "@/lib/grading";

const MIN_SCORE = 0;
const MAX_SCORE = 100;

interface UpdateScoreBody {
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

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ examId: string; id: string }> }
) {
  const auth = requireSchoolContext(request);
  if ("response" in auth) return auth.response;
  const { context } = auth;

  const { examId, id } = await params;

  const exam = await prisma.exam.findFirst({
    where: { id: examId, schoolId: context.schoolId },
    include: { class: true },
  });

  if (!exam) {
    return NextResponse.json({ error: "Exam not found" }, { status: 404 });
  }

  const existing = await prisma.score.findFirst({
    where: { id, examId, schoolId: context.schoolId },
  });

  if (!existing) {
    return NextResponse.json({ error: "Score not found" }, { status: 404 });
  }

  let body: UpdateScoreBody;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const { score } = body;

  if (!isValidScore(score)) {
    return NextResponse.json(
      { error: `score must be a number between ${MIN_SCORE} and ${MAX_SCORE}` },
      { status: 400 }
    );
  }

  const allowed = await canSubmitScore(context, existing.subjectId, exam.classId);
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

  const updated = await prisma.score.update({
    where: { id },
    data: { score, competencyLevel },
  });

  return NextResponse.json({ score: updated });
}
