import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireSchoolContext } from "@/lib/auth/require-school-context";
import { requireRole } from "@/lib/auth/rbac";
import { isNonEmptyString } from "@/lib/validation";
import { resolveClassAndStream } from "@/lib/students/resolve-class-stream";

interface CreateStudentBody {
  name?: string;
  admissionNumber?: string;
  classId?: string;
  streamId?: string;
}

export async function POST(request: Request) {
  const auth = requireSchoolContext(request);
  if ("response" in auth) return auth.response;
  const { context } = auth;

  const denied = requireRole(context, ["SCHOOL_ADMIN", "HOD"]);
  if (denied) return denied;

  let body: CreateStudentBody;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const { name, admissionNumber, classId, streamId } = body;

  if (!isNonEmptyString(name)) {
    return NextResponse.json({ error: "name is required" }, { status: 400 });
  }

  if (!isNonEmptyString(admissionNumber)) {
    return NextResponse.json(
      { error: "admissionNumber is required" },
      { status: 400 }
    );
  }

  if (!isNonEmptyString(classId) || !isNonEmptyString(streamId)) {
    return NextResponse.json(
      { error: "classId and streamId are required" },
      { status: 400 }
    );
  }

  const resolved = await resolveClassAndStream(context.schoolId, classId, streamId);
  if (!resolved.ok) {
    return NextResponse.json({ error: resolved.error }, { status: 400 });
  }

  try {
    const student = await prisma.student.create({
      data: {
        name,
        admissionNumber,
        schoolId: context.schoolId,
        classId: resolved.classId,
        streamId: resolved.streamId,
      },
    });

    // gradeBand is never stored on Student — it's always the enrolled
    // class's gradeBand, which resolveClassAndStream already fetched.
    return NextResponse.json(
      { student: { ...student, gradeBand: resolved.gradeBand } },
      { status: 201 }
    );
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

export async function GET(request: Request) {
  const auth = requireSchoolContext(request);
  if ("response" in auth) return auth.response;
  const { context } = auth;

  const url = new URL(request.url);
  const classId = url.searchParams.get("classId");
  const streamId = url.searchParams.get("streamId");
  const includeInactive = url.searchParams.get("includeInactive") === "true";

  const where: Prisma.StudentWhereInput = {
    schoolId: context.schoolId,
    ...(includeInactive ? {} : { isActive: true }),
  };

  if (classId !== null) where.classId = classId;
  if (streamId !== null) where.streamId = streamId;

  const students = await prisma.student.findMany({
    where,
    include: { class: { select: { gradeBand: true } } },
    orderBy: { createdAt: "asc" },
  });

  const shaped = students.map(({ class: studentClass, ...student }) => ({
    ...student,
    gradeBand: studentClass.gradeBand,
  }));

  return NextResponse.json({ students: shaped });
}
