"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Role } from "@prisma/client";

import { apiFetch } from "@/lib/api/fetch";

export type StaffRole = "TEACHER" | "HOD";

export interface StaffUser {
  id: string;
  email: string;
  name: string;
  role: Role;
  schoolId: string;
  isActive: boolean;
  createdAt: string;
}

export interface StaffFilters {
  includeInactive?: boolean;
}

const USERS_BASE_KEY = "users";

export function usersKey(filters: StaffFilters) {
  return [USERS_BASE_KEY, filters.includeInactive ?? false] as const;
}

export function useUsers(filters: StaffFilters = {}) {
  return useQuery({
    queryKey: usersKey(filters),
    queryFn: () => {
      const params = new URLSearchParams();
      if (filters.includeInactive) params.set("includeInactive", "true");
      const qs = params.toString();

      return apiFetch<{ users: StaffUser[] }>(`/api/users${qs ? `?${qs}` : ""}`).then(
        (r) => r.users
      );
    },
  });
}

export function useCreateUser() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: {
      name: string;
      email: string;
      password: string;
      role: StaffRole;
    }) =>
      apiFetch<{ user: StaffUser }>("/api/users", {
        method: "POST",
        body: JSON.stringify(data),
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [USERS_BASE_KEY] }),
  });
}

export function useDeactivateUser() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<{ success: true }>(`/api/users/${id}`, { method: "DELETE" }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [USERS_BASE_KEY] }),
  });
}
