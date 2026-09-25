import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireSchoolContext } from "@/lib/auth/require-school-context";
import { requireRole } from "@/lib/auth/rbac";
import { hashPassword } from "@/lib/auth/password";
import { isNonEmptyString, isValidEmail } from "@/lib/validation";

const STAFF_ROLES = ["TEACHER", "HOD"] as const;
type StaffRole = (typeof STAFF_ROLES)[number];

function isStaffRole(value: unknown): value is StaffRole {
  return typeof value === "string" && (STAFF_ROLES as readonly string[]).includes(value);
}

interface CreateUserBody {
  email?: string;
  password?: string;
  name?: string;
  role?: string;
}

const userSelect = {
  id: true,
  email: true,
  name: true,
  role: true,
  schoolId: true,
  isActive: true,
  createdAt: true,
} satisfies Prisma.UserSelect;

export async function POST(request: Request) {
  const auth = requireSchoolContext(request);
  if ("response" in auth) return auth.response;
  const { context } = auth;

  const denied = requireRole(context, ["SCHOOL_ADMIN"]);
  if (denied) return denied;

  let body: CreateUserBody;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const { email, password, name, role } = body;

  if (!isNonEmptyString(name)) {
    return NextResponse.json({ error: "name is required" }, { status: 400 });
  }

  if (!isValidEmail(email)) {
    return NextResponse.json(
      { error: "email is not a valid email address" },
      { status: 400 }
    );
  }

  if (!isNonEmptyString(password) || password.length < 8) {
    return NextResponse.json(
      { error: "password must be at least 8 characters" },
      { status: 400 }
    );
  }

  if (!isStaffRole(role)) {
    return NextResponse.json(
      { error: "role must be one of TEACHER, HOD" },
      { status: 400 }
    );
  }

  try {
    const passwordHash = await hashPassword(password);

    const user = await prisma.user.create({
      data: {
        email,
        password: passwordHash,
        name,
        role,
        schoolId: context.schoolId,
      },
      select: userSelect,
    });

    return NextResponse.json({ user }, { status: 201 });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return NextResponse.json(
        { error: "A user with this email already exists" },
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

  const denied = requireRole(context, ["SCHOOL_ADMIN", "HOD"]);
  if (denied) return denied;

  const url = new URL(request.url);
  const includeInactive = url.searchParams.get("includeInactive") === "true";

  const users = await prisma.user.findMany({
    where: {
      schoolId: context.schoolId,
      role: { in: STAFF_ROLES as unknown as StaffRole[] },
      ...(includeInactive ? {} : { isActive: true }),
    },
    select: userSelect,
    orderBy: { createdAt: "asc" },
  });

  return NextResponse.json({ users });
}
