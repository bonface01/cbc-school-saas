import { NextResponse } from "next/server";
import { Prisma, Term } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireSchoolContext } from "@/lib/auth/require-school-context";
import { requireRole } from "@/lib/auth/rbac";
import { isNonEmptyString, isValidTerm } from "@/lib/validation";

const MIN_ACADEMIC_YEAR = 2000;
const MAX_ACADEMIC_YEAR = 2100;

interface CreateExamBody {
  name?: string;
  term?: string;
  academicYear?: number;
  classId?: string;
}

function isValidAcademicYear(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value >= MIN_ACADEMIC_YEAR &&
    value <= MAX_ACADEMIC_YEAR
  );
}

export async function POST(request: Request) {
  const auth = requireSchoolContext(request);
  if ("response" in auth) return auth.response;
  const { context } = auth;

  const denied = requireRole(context, ["SCHOOL_ADMIN", "HOD"]);
  if (denied) return denied;

  let body: CreateExamBody;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const { name, term, academicYear, classId } = body;

  if (!isNonEmptyString(name)) {
    return NextResponse.json({ error: "name is required" }, { status: 400 });
  }

  if (!isValidTerm(term)) {
    return NextResponse.json(
      { error: "term must be one of TERM_1, TERM_2, TERM_3" },
      { status: 400 }
    );
  }

  if (!isValidAcademicYear(academicYear)) {
    return NextResponse.json(
      {
        error: `academicYear must be an integer between ${MIN_ACADEMIC_YEAR} and ${MAX_ACADEMIC_YEAR}`,
      },
      { status: 400 }
    );
  }

  if (!isNonEmptyString(classId)) {
    return NextResponse.json({ error: "classId is required" }, { status: 400 });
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

  const exam = await prisma.exam.create({
    data: {
      name,
      term,
      academicYear,
      schoolId: context.schoolId,
      classId: schoolClass.id,
    },
  });

  return NextResponse.json({ exam }, { status: 201 });
}

export async function GET(request: Request) {
  const auth = requireSchoolContext(request);
  if ("response" in auth) return auth.response;
  const { context } = auth;

  const url = new URL(request.url);
  const classId = url.searchParams.get("classId");
  const term = url.searchParams.get("term");

  if (term !== null && !isValidTerm(term)) {
    return NextResponse.json(
      { error: "term must be one of TERM_1, TERM_2, TERM_3" },
      { status: 400 }
    );
  }

  const where: Prisma.ExamWhereInput = { schoolId: context.schoolId };
  if (classId !== null) where.classId = classId;
  if (term !== null) where.term = term as Term;

  const exams = await prisma.exam.findMany({
    where,
    orderBy: { createdAt: "asc" },
  });

  return NextResponse.json({ exams });
}
