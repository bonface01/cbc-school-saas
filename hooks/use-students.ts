"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { GradeBand } from "@prisma/client";

import { apiFetch } from "@/lib/api/fetch";

export interface Student {
  id: string;
  name: string;
  admissionNumber: string;
  gradeBand: GradeBand;
  schoolId: string;
  classId: string;
  streamId: string;
  isActive: boolean;
  createdAt: string;
}

export interface StudentFilters {
  classId?: string;
  streamId?: string;
  includeInactive?: boolean;
}

const STUDENTS_BASE_KEY = "students";

export function studentsKey(filters: StudentFilters) {
  return [
    STUDENTS_BASE_KEY,
    filters.classId ?? "",
    filters.streamId ?? "",
    filters.includeInactive ?? false,
  ] as const;
}

export function useStudents(filters: StudentFilters = {}) {
  return useQuery({
    queryKey: studentsKey(filters),
    queryFn: () => {
      const params = new URLSearchParams();
      if (filters.classId) params.set("classId", filters.classId);
      if (filters.streamId) params.set("streamId", filters.streamId);
      if (filters.includeInactive) params.set("includeInactive", "true");
      const qs = params.toString();

      return apiFetch<{ students: Student[] }>(
        `/api/students${qs ? `?${qs}` : ""}`
      ).then((r) => r.students);
    },
  });
}

export function useCreateStudent() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: {
      name: string;
      admissionNumber: string;
      classId: string;
      streamId: string;
    }) =>
      apiFetch<{ student: Student }>("/api/students", {
        method: "POST",
        body: JSON.stringify(data),
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [STUDENTS_BASE_KEY] }),
  });
}

export function useUpdateStudent() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      ...data
    }: {
      id: string;
      name?: string;
      admissionNumber?: string;
      classId?: string;
      streamId?: string;
    }) =>
      apiFetch<{ student: Student }>(`/api/students/${id}`, {
        method: "PATCH",
        body: JSON.stringify(data),
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [STUDENTS_BASE_KEY] }),
  });
}

export function useDeactivateStudent() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<{ success: true }>(`/api/students/${id}`, { method: "DELETE" }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [STUDENTS_BASE_KEY] }),
  });
}
