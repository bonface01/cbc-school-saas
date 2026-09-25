"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { apiFetch } from "@/lib/api/fetch";

export interface Score {
  id: string;
  score: number;
  competencyLevel: string | null;
  schoolId: string;
  studentId: string;
  subjectId: string;
  examId: string;
  createdAt: string;
  updatedAt: string;
}

const SCORES_BASE_KEY = "scores";

export function scoresKey(examId: string, subjectId: string | null) {
  return [SCORES_BASE_KEY, examId, subjectId ?? ""] as const;
}

export function useScores(examId: string, subjectId: string | null) {
  return useQuery({
    queryKey: scoresKey(examId, subjectId),
    queryFn: () =>
      apiFetch<{ scores: Score[] }>(
        `/api/exams/${examId}/scores?subjectId=${subjectId}`
      ).then((r) => r.scores),
    enabled: !!subjectId,
  });
}

export function useCreateScore(examId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: { studentId: string; subjectId: string; score: number }) =>
      apiFetch<{ score: Score }>(`/api/exams/${examId}/scores`, {
        method: "POST",
        body: JSON.stringify(data),
      }),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: [SCORES_BASE_KEY, examId] }),
  });
}

export function useUpdateScore(examId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, score }: { id: string; score: number }) =>
      apiFetch<{ score: Score }>(`/api/exams/${examId}/scores/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ score }),
      }),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: [SCORES_BASE_KEY, examId] }),
  });
}
