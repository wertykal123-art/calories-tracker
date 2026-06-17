import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { CurrentTargets, TargetInput } from "@ct/shared";
import { api, ApiError } from "../lib/api";

export function useTargets() {
  return useQuery({
    queryKey: ["targets"],
    queryFn: async () => {
      try {
        return await api.get<CurrentTargets>("/targets/current");
      } catch (e) {
        if (e instanceof ApiError && e.status === 404) return null;
        throw e;
      }
    },
  });
}

export function useSaveTarget() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: TargetInput) => api.post("/targets", input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["targets"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}
