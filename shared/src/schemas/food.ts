import { z } from "zod";

/** Canonical nutrition values stored per 100g. */
export const per100gSchema = z.object({
  kcalPer100g: z.number().min(0),
  proteinPer100g: z.number().min(0),
  carbsPer100g: z.number().min(0),
  fatPer100g: z.number().min(0),
  fiberPer100g: z.number().min(0).optional(),
  sugarPer100g: z.number().min(0).optional(),
});

export const customFoodInputSchema = per100gSchema.extend({
  name: z.string().min(1).max(120),
  brand: z.string().max(120).optional(),
  barcode: z.string().max(40).optional(),
  source: z.enum(["custom", "off"]).default("custom"),
  servingSizeG: z.number().positive().default(100),
  isFavorite: z.boolean().default(false),
});
export type CustomFoodInput = z.infer<typeof customFoodInputSchema>;

export const customFoodUpdateSchema = customFoodInputSchema.partial();
export type CustomFoodUpdate = z.infer<typeof customFoodUpdateSchema>;

/** Normalized result returned from the Open Food Facts proxy. */
export interface FoodSearchResult {
  barcode: string;
  name: string;
  brand?: string;
  imageUrl?: string;
  servingSizeG?: number;
  kcalPer100g: number;
  proteinPer100g: number;
  carbsPer100g: number;
  fatPer100g: number;
  fiberPer100g?: number;
  sugarPer100g?: number;
}
