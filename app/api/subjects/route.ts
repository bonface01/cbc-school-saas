import { NextResponse } from "next/server";
import { GradeBand, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireSchoolContext } from "@/lib/auth/require-school-context";
import { requireRole } from "@/lib/auth/rbac";
import { isNonEmptyString, isValidGradeBand } from "@/lib/validation";

interface CreateSubjectBody {
  name?: string;
  gradeBand?: string;
}

export async function POST(request: Request) {
  const auth = requireSchoolContext(request);
  if ("response" in auth) return auth.response;
  const { context } = auth;

  const denied = requireRole(context, ["SCHOOL_ADMIN"]);
  if (denied) return denied;

  let body: CreateSubjectBody;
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

  const subject = await prisma.subject.create({
    data: { name, gradeBand, schoolId: context.schoolId },
  });

  return NextResponse.json({ subject }, { status: 201 });
}

export async function GET(request: Request) {
  const auth = requireSchoolContext(request);
  if ("response" in auth) return auth.response;
  const { context } = auth;

  const url = new URL(request.url);
  const gradeBandParam = url.searchParams.get("gradeBand");

  if (gradeBandParam !== null && !isValidGradeBand(gradeBandParam)) {
    return NextResponse.json(
      {
        error:
          "gradeBand must be one of LOWER_PRIMARY, UPPER_PRIMARY, JUNIOR_SCHOOL, SENIOR_SCHOOL",
      },
      { status: 400 }
    );
  }

  const where: Prisma.SubjectWhereInput = { schoolId: context.schoolId };
  if (gradeBandParam !== null) {
    where.gradeBand = gradeBandParam as GradeBand;
  }

  const subjects = await prisma.subject.findMany({
    where,
    orderBy: { createdAt: "asc" },
  });

  return NextResponse.json({ subjects });
}
