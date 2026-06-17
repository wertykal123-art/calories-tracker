import { z } from "zod";
import { MEAL_TYPES } from "../types/nutrition.js";

/** A date string normalized to a Monday, e.g. "2026-06-15". */
export const weekStartSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Expected YYYY-MM-DD");

export const createPlannedMealSchema = z.object({
  weekStart: weekStartSchema,
  dayOfWeek: z.number().int().min(0).max(6),
  mealType: z.enum(MEAL_TYPES),
});
export type CreatePlannedMealInput = z.infer<typeof createPlannedMealSchema>;

export const updatePlannedMealSchema = z.object({
  dayOfWeek: z.number().int().min(0).max(6).optional(),
  mealType: z.enum(MEAL_TYPES).optional(),
  position: z.number().int().min(0).optional(),
  eaten: z.boolean().optional(),
});
export type UpdatePlannedMealInput = z.infer<typeof updatePlannedMealSchema>;

/** Add a food to a meal: either reference a library food or pass a snapshot. */
export const addMealItemSchema = z.object({
  customFoodId: z.string().optional(),
  quantityG: z.number().positive(),
  // Snapshot of per-100g macros + name (required when no customFoodId).
  name: z.string().min(1).optional(),
  kcalPer100g: z.number().min(0).optional(),
  proteinPer100g: z.number().min(0).optional(),
  carbsPer100g: z.number().min(0).optional(),
  fatPer100g: z.number().min(0).optional(),
  fiberPer100g: z.number().min(0).optional(),
  sugarPer100g: z.number().min(0).optional(),
});
export type AddMealItemInput = z.infer<typeof addMealItemSchema>;

export const updateMealItemSchema = z.object({
  quantityG: z.number().positive(),
});
export type UpdateMealItemInput = z.infer<typeof updateMealItemSchema>;

export const copyMealsSchema = z.object({
  mode: z.enum(["day", "week"]),
  fromWeekStart: weekStartSchema,
  fromDayOfWeek: z.number().int().min(0).max(6).optional(),
  toWeekStart: weekStartSchema,
  toDayOfWeek: z.number().int().min(0).max(6).optional(),
});
export type CopyMealsInput = z.infer<typeof copyMealsSchema>;
