import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  AddMealItemInput,
  CopyMealsInput,
  CreatePlannedMealInput,
  MealType,
  UpdatePlannedMealInput,
} from "@ct/shared";
import { api } from "../lib/api";
import type { WeekResponse } from "../lib/types";

export function useWeekPlan(weekStart: string) {
  return useQuery({
    queryKey: ["week", weekStart],
    queryFn: () => api.get<WeekResponse>(`/meals/week?weekStart=${weekStart}`),
  });
}

export function useMealMutations(weekStart: string) {
  const qc = useQueryClient();
  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ["week", weekStart] });
    qc.invalidateQueries({ queryKey: ["dashboard"] });
  };

  const addMeal = useMutation({
    mutationFn: (input: { dayOfWeek: number; mealType: MealType }) =>
      api.post(`/meals/planned`, { weekStart, ...input } satisfies CreatePlannedMealInput),
    onSuccess: invalidate,
  });

  const updateMeal = useMutation({
    mutationFn: ({ id, ...patch }: { id: string } & UpdatePlannedMealInput) =>
      api.patch(`/meals/planned/${id}`, patch),
    onSuccess: invalidate,
  });

  const deleteMeal = useMutation({
    mutationFn: (id: string) => api.delete(`/meals/planned/${id}`),
    onSuccess: invalidate,
  });

  const addItem = useMutation({
    mutationFn: ({ mealId, ...item }: { mealId: string } & AddMealItemInput) =>
      api.post(`/meals/planned/${mealId}/items`, item),
    onSuccess: invalidate,
  });

  const updateItem = useMutation({
    mutationFn: ({ id, quantityG }: { id: string; quantityG: number }) =>
      api.patch(`/meals/items/${id}`, { quantityG }),
    onSuccess: invalidate,
  });

  const deleteItem = useMutation({
    mutationFn: (id: string) => api.delete(`/meals/items/${id}`),
    onSuccess: invalidate,
  });

  const copy = useMutation({
    mutationFn: (input: CopyMealsInput) => api.post(`/meals/copy`, input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["week"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });

  return { addMeal, updateMeal, deleteMeal, addItem, updateItem, deleteItem, copy };
}
