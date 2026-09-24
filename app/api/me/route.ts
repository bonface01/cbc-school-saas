import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthContext } from "@/lib/auth/context";

export async function GET(request: Request) {
  // Not requireSchoolContext: a SUPER_ADMIN has no schoolId and should
  // still be able to fetch their own profile (with schoolName: null),
  // not be rejected outright.
  const context = getAuthContext(request);

  if (!context) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const user = await prisma.user.findUnique({
    where: { id: context.userId },
    include: { school: { select: { name: true } } },
  });

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  return NextResponse.json({
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    schoolId: user.schoolId,
    schoolName: user.school?.name ?? null,
  });
}
