import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSchoolContext } from "@/lib/auth/require-school-context";
import { requireRole } from "@/lib/auth/rbac";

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

  return NextResponse.json({ exam });
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ examId: string }> }
) {
  const auth = requireSchoolContext(request);
  if ("response" in auth) return auth.response;
  const { context } = auth;

  const denied = requireRole(context, ["SCHOOL_ADMIN", "HOD"]);
  if (denied) return denied;

  const { examId } = await params;

  const exam = await prisma.exam.findFirst({
    where: { id: examId, schoolId: context.schoolId },
  });

  if (!exam) {
    return NextResponse.json({ error: "Exam not found" }, { status: 404 });
  }

  const scoreCount = await prisma.score.count({
    where: { examId, schoolId: context.schoolId },
  });

  if (scoreCount > 0) {
    return NextResponse.json(
      { error: "Cannot delete an exam that already has scores recorded" },
      { status: 409 }
    );
  }

  await prisma.exam.delete({ where: { id: examId } });

  return NextResponse.json({ success: true });
}
