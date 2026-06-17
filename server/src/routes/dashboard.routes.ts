import { Router } from "express";
import { prisma } from "../db.js";
import { requireAuth } from "../middleware/auth.js";
import { asyncHandler } from "../middleware/error.js";
import { proteinStreak, sumTotals } from "../lib/nutrition.js";
import { getDailyTarget } from "../lib/targets.js";
import { formatDateUTC, normalizeWeekStart } from "../lib/week.js";

export const dashboardRouter = Router();
dashboardRouter.use(requireAuth);

/** dayOfWeek index (0=Mon..6=Sun) for a JS date. */
function dayIndex(d: Date): number {
  return (d.getUTCDay() + 6) % 7;
}

async function dayTotalsForWeek(userId: string, weekStart: Date) {
  const plan = await prisma.mealPlan.findUnique({
    where: { userId_weekStart: { userId, weekStart } },
    include: { plannedMeals: { include: { items: true } } },
  });
  const byDay = Array.from({ length: 7 }, (_, i) => {
    const meals = plan?.plannedMeals.filter((m) => m.dayOfWeek === i) ?? [];
    return sumTotals(meals.flatMap((m) => m.items));
  });
  return byDay;
}

// ── Today vs target ─────────────────────────────────────────
dashboardRouter.get(
  "/today",
  asyncHandler(async (req, res) => {
    const userId = req.userId!;
    const now = new Date();
    const todayUTC = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
    const weekStart = normalizeWeekStart(formatDateUTC(todayUTC));
    const di = dayIndex(todayUTC);

    const byDay = await dayTotalsForWeek(userId, weekStart);
    const consumed = byDay[di];
    const target = await getDailyTarget(userId);

    res.json({
      date: formatDateUTC(todayUTC),
      consumed,
      target: target
        ? { kcal: target.kcal, proteinG: target.proteinG, carbsG: target.carbsG, fatG: target.fatG }
        : null,
      remaining: target
        ? {
            kcal: Math.round(target.kcal - consumed.kcal),
            protein: Math.round(target.proteinG - consumed.protein),
          }
        : null,
    });
  }),
);

// ── Week rollup ─────────────────────────────────────────────
dashboardRouter.get(
  "/week",
  asyncHandler(async (req, res) => {
    const userId = req.userId!;
    const weekStartStr = String(req.query.weekStart ?? formatDateUTC(new Date()));
    const weekStart = normalizeWeekStart(weekStartStr);

    const byDay = await dayTotalsForWeek(userId, weekStart);
    const weekTotals = sumTotals(
      byDay.map((d) => ({ kcal: d.kcal, protein: d.protein, carbs: d.carbs, fat: d.fat, fiber: d.fiber, sugar: d.sugar })),
    );
    const target = await getDailyTarget(userId);

    // How far into the week we are (for streak + "days remaining").
    const now = new Date();
    const todayUTC = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
    const thisWeekStart = normalizeWeekStart(formatDateUTC(todayUTC));
    const isCurrentWeek = thisWeekStart.getTime() === weekStart.getTime();
    const upToDay = isCurrentWeek ? dayIndex(todayUTC) : 6;

    const streak = target
      ? proteinStreak(byDay.map((d) => d.protein), target.proteinG, upToDay)
      : 0;

    res.json({
      weekStart: formatDateUTC(weekStart),
      days: byDay.map((totals, dayOfWeek) => ({ dayOfWeek, totals })),
      weekTotals,
      dailyTarget: target
        ? { kcal: target.kcal, proteinG: target.proteinG, carbsG: target.carbsG, fatG: target.fatG }
        : null,
      weeklyTarget: target
        ? { kcal: target.kcal * 7, proteinG: target.proteinG * 7 }
        : null,
      proteinStreak: streak,
      daysRemaining: isCurrentWeek ? 6 - upToDay : 0,
    });
  }),
);
