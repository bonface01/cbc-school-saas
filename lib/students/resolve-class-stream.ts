import { prisma } from "@/lib/prisma";
import type { GradeBand } from "@prisma/client";

type ResolveResult =
  | { ok: true; classId: string; streamId: string; gradeBand: GradeBand }
  | { ok: false; error: string };

/**
 * Confirms classId and streamId both belong to the given school, and that
 * the stream is actually a stream of that class — used by both student
 * enrollment and student moves (class/stream re-validation on PATCH).
 */
export async function resolveClassAndStream(
  schoolId: string,
  classId: string,
  streamId: string
): Promise<ResolveResult> {
  const schoolClass = await prisma.class.findFirst({
    where: { id: classId, schoolId },
  });

  if (!schoolClass) {
    return { ok: false, error: "classId does not refer to a class in this school" };
  }

  const stream = await prisma.stream.findFirst({
    where: { id: streamId, schoolId },
  });

  if (!stream) {
    return { ok: false, error: "streamId does not refer to a stream in this school" };
  }

  if (stream.classId !== schoolClass.id) {
    return { ok: false, error: "streamId does not belong to the given classId" };
  }

  return {
    ok: true,
    classId: schoolClass.id,
    streamId: stream.id,
    gradeBand: schoolClass.gradeBand,
  };
}
