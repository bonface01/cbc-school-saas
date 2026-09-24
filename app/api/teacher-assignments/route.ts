import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireSchoolContext } from "@/lib/auth/require-school-context";
import { requireRole } from "@/lib/auth/rbac";
import { isNonEmptyString } from "@/lib/validation";

interface CreateTeacherAssignmentBody {
  userId?: string;
  subjectId?: string;
  classId?: string;
}

export async function POST(request: Request) {
  const auth = requireSchoolContext(request);
  if ("response" in auth) return auth.response;
  const { context } = auth;

  const denied = requireRole(context, ["SCHOOL_ADMIN", "HOD"]);
  if (denied) return denied;

  let body: CreateTeacherAssignmentBody;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const { userId, subjectId, classId } = body;

  if (
    !isNonEmptyString(userId) ||
    !isNonEmptyString(subjectId) ||
    !isNonEmptyString(classId)
  ) {
    return NextResponse.json(
      { error: "userId, subjectId, and classId are all required" },
      { status: 400 }
    );
  }

  const teacher = await prisma.user.findFirst({
    where: { id: userId, schoolId: context.schoolId },
  });

  if (!teacher) {
    return NextResponse.json(
      { error: "userId does not refer to a user in this school" },
      { status: 400 }
    );
  }

  if (teacher.role !== "TEACHER") {
    return NextResponse.json(
      { error: "userId must refer to a user with the TEACHER role" },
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

  const schoolClass = await prisma.class.findFirst({
    where: { id: classId, schoolId: context.schoolId },
  });

  if (!schoolClass) {
    return NextResponse.json(
      { error: "classId does not refer to a class in this school" },
      { status: 400 }
    );
  }

  try {
    const assignment = await prisma.teacherAssignment.create({
      data: {
        schoolId: context.schoolId,
        userId: teacher.id,
        subjectId: subject.id,
        classId: schoolClass.id,
      },
    });

    return NextResponse.json({ teacherAssignment: assignment }, { status: 201 });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return NextResponse.json(
        { error: "This teacher is already assigned to this subject and class" },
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
  const teacherId = url.searchParams.get("teacherId");
  const classId = url.searchParams.get("classId");

  const where: Prisma.TeacherAssignmentWhereInput = {
    schoolId: context.schoolId,
  };

  if (teacherId !== null) where.userId = teacherId;
  if (classId !== null) where.classId = classId;

  const assignments = await prisma.teacherAssignment.findMany({
    where,
    orderBy: { createdAt: "asc" },
  });

  return NextResponse.json({ teacherAssignments: assignments });
}
