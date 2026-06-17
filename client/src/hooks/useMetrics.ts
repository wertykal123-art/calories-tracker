import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { BodyMetricInput } from "@ct/shared";
import { api } from "../lib/api";
import type { BodyMetricDTO, LatestMetrics } from "../lib/types";

export function useMetrics() {
  return useQuery({
    queryKey: ["metrics"],
    queryFn: () => api.get<BodyMetricDTO[]>("/metrics"),
  });
}

export function useLatestMetrics() {
  return useQuery({
    queryKey: ["metrics", "latest"],
    queryFn: () => api.get<LatestMetrics>("/metrics/latest"),
  });
}

export function useMetricMutations() {
  const qc = useQueryClient();
  const invalidate = () => qc.invalidateQueries({ queryKey: ["metrics"] });

  const create = useMutation({
    mutationFn: (input: BodyMetricInput) => api.post("/metrics", input),
    onSuccess: invalidate,
  });
  const remove = useMutation({
    mutationFn: (id: string) => api.delete(`/metrics/${id}`),
    onSuccess: invalidate,
  });

  return { create, remove };
}
