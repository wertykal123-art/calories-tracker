import { z } from "zod";

export const bodyMetricInputSchema = z
  .object({
    measuredAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Expected YYYY-MM-DD"),
    weightKg: z.number().positive().max(500).optional(),
    heightCm: z.number().positive().max(300).optional(),
    bodyFatPct: z.number().min(0).max(100).optional(),
    waistCm: z.number().positive().max(300).optional(),
    chestCm: z.number().positive().max(300).optional(),
    armCm: z.number().positive().max(150).optional(),
    note: z.string().max(500).optional(),
  })
  .refine(
    (m) =>
      m.weightKg != null ||
      m.heightCm != null ||
      m.bodyFatPct != null ||
      m.waistCm != null ||
      m.chestCm != null ||
      m.armCm != null,
    { message: "Enter at least one measurement" },
  );
export type BodyMetricInput = z.infer<typeof bodyMetricInputSchema>;

export const bodyMetricUpdateSchema = bodyMetricInputSchema;
