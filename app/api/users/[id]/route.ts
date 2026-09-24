import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSchoolContext } from "@/lib/auth/require-school-context";
import { requireRole } from "@/lib/auth/rbac";

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = requireSchoolContext(request);
  if ("response" in auth) return auth.response;
  const { context } = auth;

  const denied = requireRole(context, ["SCHOOL_ADMIN"]);
  if (denied) return denied;

  const { id } = await params;

  if (id === context.userId) {
    return NextResponse.json(
      { error: "You cannot deactivate your own account" },
      { status: 400 }
    );
  }

  const existing = await prisma.user.findFirst({
    where: { id, schoolId: context.schoolId },
  });

  if (!existing) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  if (existing.role !== "TEACHER" && existing.role !== "HOD") {
    return NextResponse.json(
      { error: "This endpoint only manages TEACHER and HOD staff accounts" },
      { status: 400 }
    );
  }

  const user = await prisma.user.update({
    where: { id },
    data: { isActive: false },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      schoolId: true,
      isActive: true,
      createdAt: true,
    },
  });

  return NextResponse.json({ success: true, user });
}
