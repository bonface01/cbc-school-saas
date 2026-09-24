import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSchoolContext } from "@/lib/auth/require-school-context";
import { requireRole } from "@/lib/auth/rbac";
import { isNonEmptyString, isValidGradeBand } from "@/lib/validation";

interface CreateClassBody {
  name?: string;
  gradeBand?: string;
}

export async function POST(request: Request) {
  const auth = requireSchoolContext(request);
  if ("response" in auth) return auth.response;
  const { context } = auth;

  const denied = requireRole(context, ["SCHOOL_ADMIN"]);
  if (denied) return denied;

  let body: CreateClassBody;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const { name, gradeBand } = body;

  if (!isNonEmptyString(name)) {
    return NextResponse.json({ error: "name is required" }, { status: 400 });
  }

  if (!isValidGradeBand(gradeBand)) {
    return NextResponse.json(
      {
        error:
          "gradeBand must be one of LOWER_PRIMARY, UPPER_PRIMARY, JUNIOR_SCHOOL, SENIOR_SCHOOL",
      },
      { status: 400 }
    );
  }

  const schoolClass = await prisma.class.create({
    data: { name, gradeBand, schoolId: context.schoolId },
  });

  return NextResponse.json({ class: schoolClass }, { status: 201 });
}

export async function GET(request: Request) {
  const auth = requireSchoolContext(request);
  if ("response" in auth) return auth.response;
  const { context } = auth;

  const classes = await prisma.class.findMany({
    where: { schoolId: context.schoolId },
    include: {
      _count: {
        select: { streams: true, students: { where: { isActive: true } } },
      },
    },
    orderBy: { createdAt: "asc" },
  });

  const shaped = classes.map(({ _count, ...schoolClass }) => ({
    ...schoolClass,
    streamCount: _count.streams,
    studentCount: _count.students,
  }));

  return NextResponse.json({ classes: shaped });
}
