import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireSchoolContext } from "@/lib/auth/require-school-context";
import { requireRole } from "@/lib/auth/rbac";
import { isNonEmptyString, isValidGradeBand } from "@/lib/validation";
import { resolveClassAndStream } from "@/lib/students/resolve-class-stream";

interface UpdateStudentBody {
  name?: string;
  admissionNumber?: string;
  classId?: string;
  streamId?: string;
  gradeBand?: string;
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = requireSchoolContext(request);
  if ("response" in auth) return auth.response;
  const { context } = auth;

  const { id } = await params;

  const student = await prisma.student.findFirst({
    where: { id, schoolId: context.schoolId },
  });

  if (!student) {
    return NextResponse.json({ error: "Student not found" }, { status: 404 });
  }

  return NextResponse.json({ student });
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = requireSchoolContext(request);
  if ("response" in auth) return auth.response;
  const { context } = auth;

  const denied = requireRole(context, ["SCHOOL_ADMIN", "HOD"]);
  if (denied) return denied;

  const { id } = await params;

  const existing = await prisma.student.findFirst({
    where: { id, schoolId: context.schoolId },
  });

  if (!existing) {
    return NextResponse.json({ error: "Student not found" }, { status: 404 });
  }

  let body: UpdateStudentBody;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const { name, admissionNumber, classId, streamId, gradeBand } = body;

  if (name !== undefined && !isNonEmptyString(name)) {
    return NextResponse.json(
      { error: "name must be a non-empty string" },
      { status: 400 }
    );
  }

  if (admissionNumber !== undefined && !isNonEmptyString(admissionNumber)) {
    return NextResponse.json(
      { error: "admissionNumber must be a non-empty string" },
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

  let resolvedClassId: string | undefined;
  let resolvedStreamId: string | undefined;

  if (classId !== undefined || streamId !== undefined) {
    const effectiveClassId = classId ?? existing.classId;
    const effectiveStreamId = streamId ?? existing.streamId;

    if (!isNonEmptyString(effectiveClassId) || !isNonEmptyString(effectiveStreamId)) {
      return NextResponse.json(
        { error: "classId and streamId must be non-empty strings" },
        { status: 400 }
      );
    }

    const resolved = await resolveClassAndStream(
      context.schoolId,
      effectiveClassId,
      effectiveStreamId
    );

    if (!resolved.ok) {
      return NextResponse.json({ error: resolved.error }, { status: 400 });
    }

    resolvedClassId = resolved.classId;
    resolvedStreamId = resolved.streamId;
  }

  try {
    const updated = await prisma.student.update({
      where: { id },
      data: {
        ...(name !== undefined ? { name } : {}),
        ...(admissionNumber !== undefined ? { admissionNumber } : {}),
        ...(gradeBand !== undefined ? { gradeBand } : {}),
        ...(resolvedClassId !== undefined ? { classId: resolvedClassId } : {}),
        ...(resolvedStreamId !== undefined ? { streamId: resolvedStreamId } : {}),
      },
    });

    return NextResponse.json({ student: updated });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return NextResponse.json(
        { error: "admissionNumber is already in use at this school" },
        { status: 409 }
      );
    }

    throw error;
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = requireSchoolContext(request);
  if ("response" in auth) return auth.response;
  const { context } = auth;

  const denied = requireRole(context, ["SCHOOL_ADMIN", "HOD"]);
  if (denied) return denied;

  const { id } = await params;

  const existing = await prisma.student.findFirst({
    where: { id, schoolId: context.schoolId },
  });

  if (!existing) {
    return NextResponse.json({ error: "Student not found" }, { status: 404 });
  }

  // Soft-delete: flips isActive rather than removing the row, so the
  // student's Score history survives for reporting after they leave.
  const student = await prisma.student.update({
    where: { id },
    data: { isActive: false },
  });

  return NextResponse.json({ success: true, student });
}
