import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSchoolContext } from "@/lib/auth/require-school-context";
import { requireRole } from "@/lib/auth/rbac";
import { isNonEmptyString } from "@/lib/validation";

interface UpdateStreamBody {
  name?: string;
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = requireSchoolContext(request);
  if ("response" in auth) return auth.response;
  const { context } = auth;

  const denied = requireRole(context, ["SCHOOL_ADMIN", "HOD"]);
  if (denied) return denied;

  const { id } = await params;

  const existing = await prisma.stream.findFirst({
    where: { id, schoolId: context.schoolId },
  });

  if (!existing) {
    return NextResponse.json({ error: "Stream not found" }, { status: 404 });
  }

  let body: UpdateStreamBody;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const { name } = body;

  if (!isNonEmptyString(name)) {
    return NextResponse.json(
      { error: "name must be a non-empty string" },
      { status: 400 }
    );
  }

  const updated = await prisma.stream.update({
    where: { id },
    data: { name },
  });

  return NextResponse.json({ stream: updated });
}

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

  const existing = await prisma.stream.findFirst({
    where: { id, schoolId: context.schoolId },
  });

  if (!existing) {
    return NextResponse.json({ error: "Stream not found" }, { status: 404 });
  }

  const enrolledCount = await prisma.student.count({
    where: { streamId: id, schoolId: context.schoolId },
  });

  if (enrolledCount > 0) {
    return NextResponse.json(
      { error: "Cannot delete a stream with students still enrolled" },
      { status: 409 }
    );
  }

  await prisma.stream.delete({ where: { id } });

  return NextResponse.json({ success: true });
}
