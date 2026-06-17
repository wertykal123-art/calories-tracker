import type { MacroTotals, MealType } from "@ct/shared";

export interface MealItemDTO {
  id: string;
  plannedMealId: string;
  customFoodId: string | null;
  name: string;
  quantityG: number;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number | null;
  sugar: number | null;
}

export interface PlannedMealDTO {
  id: string;
  mealPlanId: string;
  dayOfWeek: number;
  mealType: MealType;
  position: number;
  eaten: boolean;
  items: MealItemDTO[];
  totals: MacroTotals;
}

export interface DayDTO {
  dayOfWeek: number;
  meals: PlannedMealDTO[];
  totals: MacroTotals;
}

export interface WeekResponse {
  weekStart: string;
  mealPlanId: string;
  days: DayDTO[];
  weekTotals: MacroTotals;
}

export interface CustomFoodDTO {
  id: string;
  name: string;
  brand: string | null;
  barcode: string | null;
  source: string;
  servingSizeG: number;
  kcalPer100g: number;
  proteinPer100g: number;
  carbsPer100g: number;
  fatPer100g: number;
  fiberPer100g: number | null;
  sugarPer100g: number | null;
  isFavorite: boolean;
}

export interface BodyMetricDTO {
  id: string;
  measuredAt: string;
  weightKg: number | null;
  heightCm: number | null;
  bodyFatPct: number | null;
  waistCm: number | null;
  chestCm: number | null;
  armCm: number | null;
  note: string | null;
}

export interface LatestMetrics {
  [field: string]: { value: number; measuredAt: string } | null;
}

export interface DashboardToday {
  date: string;
  consumed: MacroTotals;
  target: { kcal: number; proteinG: number; carbsG: number | null; fatG: number | null } | null;
  remaining: { kcal: number; protein: number } | null;
}

export interface DashboardWeek {
  weekStart: string;
  days: { dayOfWeek: number; totals: MacroTotals }[];
  weekTotals: MacroTotals;
  dailyTarget: { kcal: number; proteinG: number; carbsG: number | null; fatG: number | null } | null;
  weeklyTarget: { kcal: number; proteinG: number } | null;
  proteinStreak: number;
  daysRemaining: number;
}
