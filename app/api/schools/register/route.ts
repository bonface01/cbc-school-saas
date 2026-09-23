import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/auth/password";

const SUBDOMAIN_PATTERN = /^[a-z0-9](?:[a-z0-9-]{1,61}[a-z0-9])?$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface RegisterSchoolBody {
  schoolName?: string;
  subdomain?: string;
  adminName?: string;
  adminEmail?: string;
  adminPassword?: string;
}

export async function POST(request: Request) {
  let body: RegisterSchoolBody;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const { schoolName, subdomain, adminName, adminEmail, adminPassword } = body;

  if (!schoolName || !subdomain || !adminName || !adminEmail || !adminPassword) {
    return NextResponse.json(
      {
        error:
          "schoolName, subdomain, adminName, adminEmail, and adminPassword are all required",
      },
      { status: 400 }
    );
  }

  const normalizedSubdomain = subdomain.toLowerCase();

  if (!SUBDOMAIN_PATTERN.test(normalizedSubdomain)) {
    return NextResponse.json(
      {
        error:
          "subdomain must be 3-63 characters, lowercase letters, digits, and hyphens only, and cannot start or end with a hyphen",
      },
      { status: 400 }
    );
  }

  if (!EMAIL_PATTERN.test(adminEmail)) {
    return NextResponse.json({ error: "adminEmail is not a valid email address" }, { status: 400 });
  }

  if (adminPassword.length < 8) {
    return NextResponse.json(
      { error: "adminPassword must be at least 8 characters" },
      { status: 400 }
    );
  }

  try {
    const passwordHash = await hashPassword(adminPassword);

    const { school, user } = await prisma.$transaction(async (tx) => {
      const school = await tx.school.create({
        data: {
          name: schoolName,
          subdomain: normalizedSubdomain,
        },
      });

      const user = await tx.user.create({
        data: {
          email: adminEmail,
          password: passwordHash,
          name: adminName,
          role: "SCHOOL_ADMIN",
          schoolId: school.id,
        },
      });

      return { school, user };
    });

    return NextResponse.json(
      {
        school,
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
          schoolId: user.schoolId,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      const target = (error.meta?.target as string[] | undefined)?.join(", ");
      return NextResponse.json(
        { error: `A record with this ${target ?? "value"} already exists` },
        { status: 409 }
      );
    }

    throw error;
  }
}
