import { prisma } from "../db.js";
import type { CurrentTargets } from "@ct/shared";

/** The daily target effective at a given date (most recent effectiveFrom <= date). */
export async function getDailyTarget(userId: string, at: Date = new Date()) {
  return prisma.dailyTarget.findFirst({
    where: { userId, effectiveFrom: { lte: at } },
    orderBy: { effectiveFrom: "desc" },
  });
}

export async function getCurrentTargets(userId: string): Promise<CurrentTargets | null> {
  const t = await getDailyTarget(userId);
  if (!t) return null;
  return {
    daily: { kcal: t.kcal, proteinG: t.proteinG, carbsG: t.carbsG, fatG: t.fatG },
    weekly: {
      kcal: t.kcal * 7,
      proteinG: t.proteinG * 7,
      carbsG: t.carbsG != null ? t.carbsG * 7 : null,
      fatG: t.fatG != null ? t.fatG * 7 : null,
    },
  };
}
