"use client";

import { useQuery } from "@tanstack/react-query";

import { apiFetch } from "@/lib/api/fetch";

export interface SchoolOverview {
  totalStudents: number;
  totalClasses: number;
  totalStaff: number;
  academicYear: number;
  examsThisYear: number;
}

export function useSchoolOverview() {
  return useQuery({
    queryKey: ["dashboard", "school-overview"],
    queryFn: () => apiFetch<SchoolOverview>("/api/dashboard/school-overview"),
  });
}

export interface TeacherAssignmentOverview {
  id: string;
  classId: string;
  className: string;
  subjectId: string;
  subjectName: string;
  isGradedBand: boolean;
  pendingExamCount: number;
}

export function useTeacherOverview() {
  return useQuery({
    queryKey: ["dashboard", "teacher-overview"],
    queryFn: () =>
      apiFetch<{ assignments: TeacherAssignmentOverview[] }>(
        "/api/dashboard/teacher-overview"
      ).then((r) => r.assignments),
  });
}
