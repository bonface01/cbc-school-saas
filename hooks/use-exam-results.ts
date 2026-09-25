"use client";

import { useQuery } from "@tanstack/react-query";

import { apiFetch } from "@/lib/api/fetch";

export interface ExamResultSubjectScore {
  subjectId: string;
  subjectName: string;
  score: number;
  competencyLevel: string | null;
}

export interface ExamResult {
  studentId: string;
  studentName: string;
  admissionNumber: string;
  scores: ExamResultSubjectScore[];
  mean: number | null;
  rank: number | null;
}

export interface ExamResultsResponse {
  examId: string;
  classId: string;
  totalRanked: number;
  results: ExamResult[];
}

export function useExamResults(examId: string | null) {
  return useQuery({
    queryKey: ["exam-results", examId ?? ""],
    queryFn: () => apiFetch<ExamResultsResponse>(`/api/exams/${examId}/results`),
    enabled: !!examId,
  });
}
