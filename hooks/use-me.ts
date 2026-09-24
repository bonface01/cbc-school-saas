"use client";

import { useQuery } from "@tanstack/react-query";
import type { Role } from "@prisma/client";

import { apiFetch } from "@/lib/api/fetch";

export interface Me {
  id: string;
  name: string;
  email: string;
  role: Role;
  schoolId: string | null;
  schoolName: string | null;
}

export function useMe() {
  return useQuery({
    queryKey: ["me"],
    queryFn: () => apiFetch<Me>("/api/me"),
  });
}
