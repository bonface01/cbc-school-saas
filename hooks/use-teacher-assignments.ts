"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { apiFetch } from "@/lib/api/fetch";

export interface TeacherAssignment {
  id: string;
  schoolId: string;
  userId: string;
  subjectId: string;
  classId: string;
  createdAt: string;
}

const TEACHER_ASSIGNMENTS_BASE_KEY = "teacher-assignments";

/**
 * All assignments (any class) for one teacher — powers the /staff/[userId]
 * assignment management screen.
 */
export function useTeacherAssignmentsForTeacher(teacherId: string | null) {
  return useQuery({
    queryKey: [TEACHER_ASSIGNMENTS_BASE_KEY, teacherId ?? ""],
    queryFn: () =>
      apiFetch<{ teacherAssignments: TeacherAssignment[] }>(
        `/api/teacher-assignments?teacherId=${teacherId}`
      ).then((r) => r.teacherAssignments),
    enabled: !!teacherId,
  });
}

export function useCreateTeacherAssignment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: { userId: string; subjectId: string; classId: string }) =>
      apiFetch<{ teacherAssignment: TeacherAssignment }>("/api/teacher-assignments", {
        method: "POST",
        body: JSON.stringify(data),
      }),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: [TEACHER_ASSIGNMENTS_BASE_KEY] }),
  });
}

export function useDeleteTeacherAssignment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<{ success: true }>(`/api/teacher-assignments/${id}`, {
        method: "DELETE",
      }),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: [TEACHER_ASSIGNMENTS_BASE_KEY] }),
  });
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
    queryKey: [TEACHER_ASSIGNMENTS_BASE_KEY, teacherId ?? "", classId ?? ""],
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
