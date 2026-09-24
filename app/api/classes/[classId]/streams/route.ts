import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSchoolContext } from "@/lib/auth/require-school-context";
import { requireRole } from "@/lib/auth/rbac";
import { isNonEmptyString } from "@/lib/validation";

interface CreateStreamBody {
  name?: string;
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ classId: string }> }
) {
  const auth = requireSchoolContext(request);
  if ("response" in auth) return auth.response;
  const { context } = auth;

  const denied = requireRole(context, ["SCHOOL_ADMIN", "HOD"]);
  if (denied) return denied;

  const { classId } = await params;

  const schoolClass = await prisma.class.findFirst({
    where: { id: classId, schoolId: context.schoolId },
  });

  if (!schoolClass) {
    return NextResponse.json({ error: "Class not found" }, { status: 404 });
  }

  let body: CreateStreamBody;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const { name } = body;

  if (!isNonEmptyString(name)) {
    return NextResponse.json({ error: "name is required" }, { status: 400 });
  }

  const stream = await prisma.stream.create({
    data: { name, classId: schoolClass.id, schoolId: context.schoolId },
  });

  return NextResponse.json({ stream }, { status: 201 });
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ classId: string }> }
) {
  const auth = requireSchoolContext(request);
  if ("response" in auth) return auth.response;
  const { context } = auth;

  const { classId } = await params;

  const schoolClass = await prisma.class.findFirst({
    where: { id: classId, schoolId: context.schoolId },
  });

  if (!schoolClass) {
    return NextResponse.json({ error: "Class not found" }, { status: 404 });
  }

  const streams = await prisma.stream.findMany({
    where: { classId: schoolClass.id, schoolId: context.schoolId },
    orderBy: { createdAt: "asc" },
  });

  return NextResponse.json({ streams });
}
