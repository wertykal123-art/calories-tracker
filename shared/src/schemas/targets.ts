import { z } from "zod";

export const targetInputSchema = z.object({
  kcal: z.number().int().min(0).max(20000),
  proteinG: z.number().int().min(0).max(1000),
  carbsG: z.number().int().min(0).max(2000).optional(),
  fatG: z.number().int().min(0).max(1000).optional(),
});
export type TargetInput = z.infer<typeof targetInputSchema>;

export interface CurrentTargets {
  daily: {
    kcal: number;
    proteinG: number;
    carbsG: number | null;
    fatG: number | null;
  };
  weekly: {
    kcal: number;
    proteinG: number;
    carbsG: number | null;
    fatG: number | null;
  };
}
