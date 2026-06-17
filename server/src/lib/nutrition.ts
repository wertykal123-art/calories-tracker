import { EMPTY_TOTALS, type MacroTotals } from "@ct/shared";

export interface Per100g {
  kcalPer100g: number;
  proteinPer100g: number;
  carbsPer100g: number;
  fatPer100g: number;
  fiberPer100g?: number | null;
  sugarPer100g?: number | null;
}

/** Scale per-100g nutrition to an actual gram quantity. */
export function scaleMacros(food: Per100g, quantityG: number): MacroTotals {
  const f = quantityG / 100;
  return {
    kcal: round(food.kcalPer100g * f),
    protein: round(food.proteinPer100g * f),
    carbs: round(food.carbsPer100g * f),
    fat: round(food.fatPer100g * f),
    fiber: round((food.fiberPer100g ?? 0) * f),
    sugar: round((food.sugarPer100g ?? 0) * f),
  };
}

export interface MacroLike {
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber?: number | null;
  sugar?: number | null;
}

/** Sum an array of already-scaled macro entries (e.g. MealItems). */
export function sumTotals(items: MacroLike[]): MacroTotals {
  return items.reduce<MacroTotals>(
    (acc, it) => ({
      kcal: round(acc.kcal + it.kcal),
      protein: round(acc.protein + it.protein),
      carbs: round(acc.carbs + it.carbs),
      fat: round(acc.fat + it.fat),
      fiber: round(acc.fiber + (it.fiber ?? 0)),
      sugar: round(acc.sugar + (it.sugar ?? 0)),
    }),
    { ...EMPTY_TOTALS },
  );
}

export function addTotals(a: MacroTotals, b: MacroTotals): MacroTotals {
  return {
    kcal: round(a.kcal + b.kcal),
    protein: round(a.protein + b.protein),
    carbs: round(a.carbs + b.carbs),
    fat: round(a.fat + b.fat),
    fiber: round(a.fiber + b.fiber),
    sugar: round(a.sugar + b.sugar),
  };
}

/**
 * Protein streak = number of consecutive days, counting backwards from the most
 * recent completed day, where protein met or exceeded the daily target.
 * `dailyProteinByDay` is indexed 0..6 (Mon..Sun); `upToDayIndex` is the last day
 * to consider (e.g. today, or 6 for a fully-elapsed past week).
 */
export function proteinStreak(
  dailyProteinByDay: number[],
  target: number,
  upToDayIndex: number,
): number {
  if (target <= 0) return 0;
  let streak = 0;
  for (let i = upToDayIndex; i >= 0; i--) {
    if ((dailyProteinByDay[i] ?? 0) >= target) streak++;
    else break;
  }
  return streak;
}

/** Simple trailing moving average over a numeric series. */
export function movingAverage(values: number[], window: number): (number | null)[] {
  return values.map((_, i) => {
    if (i < window - 1) return null;
    let sum = 0;
    for (let j = i - window + 1; j <= i; j++) sum += values[j];
    return round(sum / window);
  });
}

function round(n: number): number {
  return Math.round(n * 10) / 10;
}
