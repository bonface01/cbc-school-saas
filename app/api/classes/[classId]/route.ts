import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSchoolContext } from "@/lib/auth/require-school-context";
import { requireRole } from "@/lib/auth/rbac";
import { isNonEmptyString, isValidGradeBand } from "@/lib/validation";

interface UpdateClassBody {
  name?: string;
  gradeBand?: string;
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ classId: string }> }
) {
  const auth = requireSchoolContext(request);
  if ("response" in auth) return auth.response;
  const { context } = auth;

  const denied = requireRole(context, ["SCHOOL_ADMIN"]);
  if (denied) return denied;

  const { classId: id } = await params;

  const existing = await prisma.class.findFirst({
    where: { id, schoolId: context.schoolId },
  });

  if (!existing) {
    return NextResponse.json({ error: "Class not found" }, { status: 404 });
  }

  let body: UpdateClassBody;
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

  const updated = await prisma.class.update({
    where: { id },
    data: {
      ...(name !== undefined ? { name } : {}),
      ...(gradeBand !== undefined ? { gradeBand } : {}),
    },
  });

  return NextResponse.json({ class: updated });
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ classId: string }> }
) {
  const auth = requireSchoolContext(request);
  if ("response" in auth) return auth.response;
  const { context } = auth;

  const denied = requireRole(context, ["SCHOOL_ADMIN"]);
  if (denied) return denied;

  const { classId: id } = await params;

  const existing = await prisma.class.findFirst({
    where: { id, schoolId: context.schoolId },
  });

  if (!existing) {
    return NextResponse.json({ error: "Class not found" }, { status: 404 });
  }

  const enrolledCount = await prisma.student.count({
    where: { classId: id, schoolId: context.schoolId },
  });

  if (enrolledCount > 0) {
    return NextResponse.json(
      { error: "Cannot delete a class with students still enrolled" },
      { status: 409 }
    );
  }

  await prisma.class.delete({ where: { id } });

  return NextResponse.json({ success: true });
}
