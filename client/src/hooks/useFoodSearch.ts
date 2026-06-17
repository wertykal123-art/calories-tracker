import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { CustomFoodInput, FoodSearchResult } from "@ct/shared";
import { api } from "../lib/api";
import type { CustomFoodDTO } from "../lib/types";

/** Debounced Open Food Facts search. */
export function useFoodSearch(query: string) {
  const [debounced, setDebounced] = useState(query);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(query), 350);
    return () => clearTimeout(t);
  }, [query]);

  return useQuery({
    queryKey: ["foodSearch", debounced],
    queryFn: () => api.get<FoodSearchResult[]>(`/foods/search?q=${encodeURIComponent(debounced)}`),
    enabled: debounced.trim().length >= 2,
    staleTime: 5 * 60 * 1000,
  });
}

export function useCustomFoods(favoriteOnly = false) {
  return useQuery({
    queryKey: ["customFoods", favoriteOnly],
    queryFn: () =>
      api.get<CustomFoodDTO[]>(`/foods/custom${favoriteOnly ? "?favorite=true" : ""}`),
  });
}

export function useFoodMutations() {
  const qc = useQueryClient();
  const invalidate = () => qc.invalidateQueries({ queryKey: ["customFoods"] });

  const create = useMutation({
    mutationFn: (input: CustomFoodInput) => api.post<CustomFoodDTO>("/foods/custom", input),
    onSuccess: invalidate,
  });
  const update = useMutation({
    mutationFn: ({ id, ...patch }: { id: string } & Partial<CustomFoodInput>) =>
      api.patch(`/foods/custom/${id}`, patch),
    onSuccess: invalidate,
  });
  const remove = useMutation({
    mutationFn: (id: string) => api.delete(`/foods/custom/${id}`),
    onSuccess: invalidate,
  });

  return { create, update, remove };
}
