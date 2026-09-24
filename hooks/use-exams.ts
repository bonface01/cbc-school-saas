"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Term } from "@prisma/client";

import { apiFetch } from "@/lib/api/fetch";

export interface Exam {
  id: string;
  name: string;
  term: Term;
  academicYear: number;
  schoolId: string;
  classId: string;
  createdAt: string;
}

export interface ExamFilters {
  classId?: string;
  term?: Term;
}

const EXAMS_BASE_KEY = "exams";

export function examsKey(filters: ExamFilters) {
  return [EXAMS_BASE_KEY, filters.classId ?? "", filters.term ?? ""] as const;
}

export function useExams(filters: ExamFilters = {}) {
  return useQuery({
    queryKey: examsKey(filters),
    queryFn: () => {
      const params = new URLSearchParams();
      if (filters.classId) params.set("classId", filters.classId);
      if (filters.term) params.set("term", filters.term);
      const qs = params.toString();

      return apiFetch<{ exams: Exam[] }>(`/api/exams${qs ? `?${qs}` : ""}`).then(
        (r) => r.exams
      );
    },
  });
}

export function useExam(examId: string | null) {
  return useQuery({
    queryKey: [EXAMS_BASE_KEY, "one", examId ?? ""],
    queryFn: () => apiFetch<{ exam: Exam }>(`/api/exams/${examId}`).then((r) => r.exam),
    enabled: !!examId,
  });
}

export function useCreateExam() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: {
      name: string;
      term: Term;
      academicYear: number;
      classId: string;
    }) =>
      apiFetch<{ exam: Exam }>("/api/exams", {
        method: "POST",
        body: JSON.stringify(data),
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [EXAMS_BASE_KEY] }),
  });
}

export function useDeleteExam() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<{ success: true }>(`/api/exams/${id}`, { method: "DELETE" }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [EXAMS_BASE_KEY] }),
  });
}
