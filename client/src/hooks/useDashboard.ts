import { useQuery } from "@tanstack/react-query";
import { api } from "../lib/api";
import type { DashboardToday, DashboardWeek } from "../lib/types";

export function useToday() {
  return useQuery({
    queryKey: ["dashboard", "today"],
    queryFn: () => api.get<DashboardToday>("/dashboard/today"),
  });
}

export function useDashboardWeek(weekStart: string) {
  return useQuery({
    queryKey: ["dashboard", "week", weekStart],
    queryFn: () => api.get<DashboardWeek>(`/dashboard/week?weekStart=${weekStart}`),
  });
}
