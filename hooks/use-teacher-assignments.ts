"use client";

import { useQuery } from "@tanstack/react-query";

import { apiFetch } from "@/lib/api/fetch";

export interface TeacherAssignment {
  id: string;
  schoolId: string;
  userId: string;
  subjectId: string;
  classId: string;
  createdAt: string;
}

/**
 * Used to answer "is this teacher assigned to this class (for any
 * subject)?" client-side, so the scores screen can show a clear
 * "not assigned" state instead of a confusing empty/broken form.
 * SCHOOL_ADMIN/HOD don't need this — they're always allowed server-side
 * regardless of assignment.
 */
export function useTeacherAssignmentsForClass(
  teacherId: string | null,
  classId: string | null
) {
  return useQuery({
    queryKey: ["teacher-assignments", teacherId ?? "", classId ?? ""],
    queryFn: () => {
      const params = new URLSearchParams();
      if (teacherId) params.set("teacherId", teacherId);
      if (classId) params.set("classId", classId);

      return apiFetch<{ teacherAssignments: TeacherAssignment[] }>(
        `/api/teacher-assignments?${params.toString()}`
      ).then((r) => r.teacherAssignments);
    },
    enabled: !!teacherId && !!classId,
  });
}
