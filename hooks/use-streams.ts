"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { apiFetch } from "@/lib/api/fetch";
import { CLASSES_KEY } from "@/hooks/use-classes";

export interface Stream {
  id: string;
  name: string;
  classId: string;
  schoolId: string;
  createdAt: string;
}

export function streamsKey(classId: string) {
  return ["streams", classId] as const;
}

export function useStreams(classId: string | null) {
  return useQuery({
    queryKey: streamsKey(classId ?? ""),
    queryFn: () =>
      apiFetch<{ streams: Stream[] }>(`/api/classes/${classId}/streams`).then(
        (r) => r.streams
      ),
    enabled: !!classId,
  });
}

export function useCreateStream(classId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (name: string) =>
      apiFetch<{ stream: Stream }>(`/api/classes/${classId}/streams`, {
        method: "POST",
        body: JSON.stringify({ name }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: streamsKey(classId) });
      // streamCount on the class row changed too
      queryClient.invalidateQueries({ queryKey: CLASSES_KEY });
    },
  });
}

export function useUpdateStream(classId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, name }: { id: string; name: string }) =>
      apiFetch<{ stream: Stream }>(`/api/streams/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ name }),
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: streamsKey(classId) }),
  });
}

export function useDeleteStream(classId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<{ success: true }>(`/api/streams/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: streamsKey(classId) });
      queryClient.invalidateQueries({ queryKey: CLASSES_KEY });
    },
  });
}
