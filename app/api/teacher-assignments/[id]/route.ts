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

  const denied = requireRole(context, ["SCHOOL_ADMIN", "HOD"]);
  if (denied) return denied;

  const { id } = await params;

  const existing = await prisma.teacherAssignment.findFirst({
    where: { id, schoolId: context.schoolId },
  });

  if (!existing) {
    return NextResponse.json(
      { error: "Teacher assignment not found" },
      { status: 404 }
    );
  }

  await prisma.teacherAssignment.delete({ where: { id } });

  return NextResponse.json({ success: true });
}
