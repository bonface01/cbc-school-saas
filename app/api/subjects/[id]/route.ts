import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSchoolContext } from "@/lib/auth/require-school-context";
import { requireRole } from "@/lib/auth/rbac";
import { isNonEmptyString, isValidGradeBand } from "@/lib/validation";

interface UpdateSubjectBody {
  name?: string;
  gradeBand?: string;
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = requireSchoolContext(request);
  if ("response" in auth) return auth.response;
  const { context } = auth;

  const denied = requireRole(context, ["SCHOOL_ADMIN"]);
  if (denied) return denied;

  const { id } = await params;

  const existing = await prisma.subject.findFirst({
    where: { id, schoolId: context.schoolId },
  });

  if (!existing) {
    return NextResponse.json({ error: "Subject not found" }, { status: 404 });
  }

  let body: UpdateSubjectBody;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const { name, gradeBand } = body;

  if (name !== undefined && !isNonEmptyString(name)) {
    return NextResponse.json(
      { error: "name must be a non-empty string" },
      { status: 400 }
    );
  }

  if (gradeBand !== undefined && !isValidGradeBand(gradeBand)) {
    return NextResponse.json(
      {
        error:
          "gradeBand must be one of LOWER_PRIMARY, UPPER_PRIMARY, JUNIOR_SCHOOL, SENIOR_SCHOOL",
      },
      { status: 400 }
    );
  }

  const updated = await prisma.subject.update({
    where: { id },
    data: {
      ...(name !== undefined ? { name } : {}),
      ...(gradeBand !== undefined ? { gradeBand } : {}),
    },
  });

  return NextResponse.json({ subject: updated });
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = requireSchoolContext(request);
  if ("response" in auth) return auth.response;
  const { context } = auth;

  const denied = requireRole(context, ["SCHOOL_ADMIN"]);
  if (denied) return denied;

  const { id } = await params;

  const existing = await prisma.subject.findFirst({
    where: { id, schoolId: context.schoolId },
  });

  if (!existing) {
    return NextResponse.json({ error: "Subject not found" }, { status: 404 });
  }

  const scoreCount = await prisma.score.count({
    where: { subjectId: id, schoolId: context.schoolId },
  });

  if (scoreCount > 0) {
    return NextResponse.json(
      { error: "Cannot delete a subject that is referenced by existing scores" },
      { status: 409 }
    );
  }

  await prisma.subject.delete({ where: { id } });

  return NextResponse.json({ success: true });
}
