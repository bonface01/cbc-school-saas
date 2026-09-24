"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { GradeBand } from "@prisma/client";

import { apiFetch } from "@/lib/api/fetch";

export interface Subject {
  id: string;
  name: string;
  gradeBand: GradeBand;
  schoolId: string;
  createdAt: string;
}

const SUBJECTS_BASE_KEY = "subjects";

export function subjectsKey(gradeBand: GradeBand | "ALL") {
  return [SUBJECTS_BASE_KEY, gradeBand] as const;
}

export function useSubjects(gradeBand: GradeBand | "ALL") {
  return useQuery({
    queryKey: subjectsKey(gradeBand),
    queryFn: () => {
      const url =
        gradeBand === "ALL" ? "/api/subjects" : `/api/subjects?gradeBand=${gradeBand}`;
      return apiFetch<{ subjects: Subject[] }>(url).then((r) => r.subjects);
    },
  });
}

export function useCreateSubject() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: { name: string; gradeBand: GradeBand }) =>
      apiFetch<{ subject: Subject }>("/api/subjects", {
        method: "POST",
        body: JSON.stringify(data),
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [SUBJECTS_BASE_KEY] }),
  });
}

export function useUpdateSubject() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      ...data
    }: {
      id: string;
      name?: string;
      gradeBand?: GradeBand;
    }) =>
      apiFetch<{ subject: Subject }>(`/api/subjects/${id}`, {
        method: "PATCH",
        body: JSON.stringify(data),
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [SUBJECTS_BASE_KEY] }),
  });
}

export function useDeleteSubject() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<{ success: true }>(`/api/subjects/${id}`, { method: "DELETE" }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [SUBJECTS_BASE_KEY] }),
  });
}
