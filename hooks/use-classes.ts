"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { GradeBand } from "@prisma/client";

import { apiFetch } from "@/lib/api/fetch";

export interface SchoolClass {
  id: string;
  name: string;
  gradeBand: GradeBand;
  schoolId: string;
  createdAt: string;
  streamCount: number;
  studentCount: number;
}

export const CLASSES_KEY = ["classes"] as const;

export function useClasses() {
  return useQuery({
    queryKey: CLASSES_KEY,
    queryFn: () =>
      apiFetch<{ classes: SchoolClass[] }>("/api/classes").then((r) => r.classes),
  });
}

export function useCreateClass() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: { name: string; gradeBand: GradeBand }) =>
      apiFetch<{ class: SchoolClass }>("/api/classes", {
        method: "POST",
        body: JSON.stringify(data),
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: CLASSES_KEY }),
  });
}

export function useUpdateClass() {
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
      apiFetch<{ class: SchoolClass }>(`/api/classes/${id}`, {
        method: "PATCH",
        body: JSON.stringify(data),
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: CLASSES_KEY }),
  });
}

export function useDeleteClass() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<{ success: true }>(`/api/classes/${id}`, { method: "DELETE" }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: CLASSES_KEY }),
  });
}
