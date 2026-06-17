import { Router } from "express";
import {
  addMealItemSchema,
  copyMealsSchema,
  createPlannedMealSchema,
  updateMealItemSchema,
  updatePlannedMealSchema,
  type MacroTotals,
} from "@ct/shared";
import { prisma } from "../db.js";
import { requireAuth } from "../middleware/auth.js";
import { validateBody } from "../middleware/validate.js";
import { asyncHandler, HttpError } from "../middleware/error.js";
import { scaleMacros, sumTotals } from "../lib/nutrition.js";
import { normalizeWeekStart } from "../lib/week.js";

export const mealsRouter = Router();
mealsRouter.use(requireAuth);

/** Find-or-create the meal plan for a given (user, week). */
async function getOrCreatePlan(userId: string, weekStart: Date) {
  const existing = await prisma.mealPlan.findUnique({
    where: { userId_weekStart: { userId, weekStart } },
  });
  if (existing) return existing;
  return prisma.mealPlan.create({ data: { userId, weekStart } });
}

/** Verify a planned meal belongs to the user; returns it or throws 404. */
async function ownedPlannedMeal(userId: string, plannedMealId: string) {
  const pm = await prisma.plannedMeal.findFirst({
    where: { id: plannedMealId, mealPlan: { userId } },
  });
  if (!pm) throw new HttpError(404, "Meal not found");
  return pm;
}

// ── GET full week with computed totals ──────────────────────
mealsRouter.get(
  "/week",
  asyncHandler(async (req, res) => {
    const weekStartStr = String(req.query.weekStart ?? "");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(weekStartStr)) {
      throw new HttpError(400, "weekStart must be YYYY-MM-DD");
    }
    const weekStart = normalizeWeekStart(weekStartStr);
    const plan = await getOrCreatePlan(req.userId!, weekStart);

    const meals = await prisma.plannedMeal.findMany({
      where: { mealPlanId: plan.id },
      include: { items: true },
      orderBy: [{ dayOfWeek: "asc" }, { mealType: "asc" }, { position: "asc" }],
    });

    // Build per-day buckets + day totals.
    const days = Array.from({ length: 7 }, (_, dayOfWeek) => {
      const dayMeals = meals.filter((m) => m.dayOfWeek === dayOfWeek);
      const dayTotals = sumTotals(dayMeals.flatMap((m) => m.items));
      return {
        dayOfWeek,
        meals: dayMeals.map((m) => ({
          ...m,
          totals: sumTotals(m.items),
        })),
        totals: dayTotals,
      };
    });

    const weekTotals: MacroTotals = sumTotals(meals.flatMap((m) => m.items));

    res.json({
      weekStart: weekStart.toISOString().slice(0, 10),
      mealPlanId: plan.id,
      days,
      weekTotals,
    });
  }),
);

// ── Create a meal slot ──────────────────────────────────────
mealsRouter.post(
  "/planned",
  validateBody(createPlannedMealSchema),
  asyncHandler(async (req, res) => {
    const { weekStart, dayOfWeek, mealType } = req.body;
    const plan = await getOrCreatePlan(req.userId!, normalizeWeekStart(weekStart));
    const count = await prisma.plannedMeal.count({
      where: { mealPlanId: plan.id, dayOfWeek },
    });
    const meal = await prisma.plannedMeal.create({
      data: { mealPlanId: plan.id, dayOfWeek, mealType, position: count },
      include: { items: true },
    });
    res.status(201).json({ ...meal, totals: sumTotals(meal.items) });
  }),
);

// ── Update a meal slot (move / toggle eaten) ────────────────
mealsRouter.patch(
  "/planned/:id",
  validateBody(updatePlannedMealSchema),
  asyncHandler(async (req, res) => {
    await ownedPlannedMeal(req.userId!, req.params.id);
    const meal = await prisma.plannedMeal.update({
      where: { id: req.params.id },
      data: req.body,
      include: { items: true },
    });
    res.json({ ...meal, totals: sumTotals(meal.items) });
  }),
);

mealsRouter.delete(
  "/planned/:id",
  asyncHandler(async (req, res) => {
    await ownedPlannedMeal(req.userId!, req.params.id);
    await prisma.plannedMeal.delete({ where: { id: req.params.id } });
    res.json({ ok: true });
  }),
);

// ── Add a food item to a meal ───────────────────────────────
mealsRouter.post(
  "/planned/:id/items",
  validateBody(addMealItemSchema),
  asyncHandler(async (req, res) => {
    await ownedPlannedMeal(req.userId!, req.params.id);
    const body = req.body;

    let per100g;
    let name: string;

    if (body.customFoodId) {
      const food = await prisma.customFood.findFirst({
        where: { id: body.customFoodId, userId: req.userId! },
      });
      if (!food) throw new HttpError(404, "Food not found in library");
      per100g = food;
      name = food.name;
    } else {
      if (
        !body.name ||
        body.kcalPer100g == null ||
        body.proteinPer100g == null
      ) {
        throw new HttpError(400, "Provide customFoodId or a food snapshot");
      }
      per100g = {
        kcalPer100g: body.kcalPer100g,
        proteinPer100g: body.proteinPer100g,
        carbsPer100g: body.carbsPer100g ?? 0,
        fatPer100g: body.fatPer100g ?? 0,
        fiberPer100g: body.fiberPer100g ?? null,
        sugarPer100g: body.sugarPer100g ?? null,
      };
      name = body.name;
    }

    const macros = scaleMacros(per100g, body.quantityG);
    const item = await prisma.mealItem.create({
      data: {
        plannedMealId: req.params.id,
        customFoodId: body.customFoodId ?? null,
        name,
        quantityG: body.quantityG,
        ...macros,
      },
    });
    res.status(201).json(item);
  }),
);

// ── Update item quantity (rescale snapshot) ─────────────────
mealsRouter.patch(
  "/items/:id",
  validateBody(updateMealItemSchema),
  asyncHandler(async (req, res) => {
    const item = await prisma.mealItem.findFirst({
      where: { id: req.params.id, plannedMeal: { mealPlan: { userId: req.userId! } } },
    });
    if (!item) throw new HttpError(404, "Item not found");

    // Rescale from the stored snapshot's implied per-100g values.
    const factor = req.body.quantityG / item.quantityG;
    const updated = await prisma.mealItem.update({
      where: { id: item.id },
      data: {
        quantityG: req.body.quantityG,
        kcal: round(item.kcal * factor),
        protein: round(item.protein * factor),
        carbs: round(item.carbs * factor),
        fat: round(item.fat * factor),
        fiber: item.fiber != null ? round(item.fiber * factor) : null,
        sugar: item.sugar != null ? round(item.sugar * factor) : null,
      },
    });
    res.json(updated);
  }),
);

mealsRouter.delete(
  "/items/:id",
  asyncHandler(async (req, res) => {
    const item = await prisma.mealItem.findFirst({
      where: { id: req.params.id, plannedMeal: { mealPlan: { userId: req.userId! } } },
    });
    if (!item) throw new HttpError(404, "Item not found");
    await prisma.mealItem.delete({ where: { id: item.id } });
    res.json({ ok: true });
  }),
);

// ── Copy a day or whole week ────────────────────────────────
mealsRouter.post(
  "/copy",
  validateBody(copyMealsSchema),
  asyncHandler(async (req, res) => {
    const { mode, fromWeekStart, fromDayOfWeek, toWeekStart, toDayOfWeek } = req.body;
    const userId = req.userId!;
    const fromPlan = await getOrCreatePlan(userId, normalizeWeekStart(fromWeekStart));
    const toPlan = await getOrCreatePlan(userId, normalizeWeekStart(toWeekStart));

    const where =
      mode === "day"
        ? { mealPlanId: fromPlan.id, dayOfWeek: fromDayOfWeek }
        : { mealPlanId: fromPlan.id };

    const source = await prisma.plannedMeal.findMany({
      where,
      include: { items: true },
    });

    for (const meal of source) {
      const targetDay = mode === "day" ? (toDayOfWeek ?? meal.dayOfWeek) : meal.dayOfWeek;
      await prisma.plannedMeal.create({
        data: {
          mealPlanId: toPlan.id,
          dayOfWeek: targetDay,
          mealType: meal.mealType,
          position: meal.position,
          items: {
            create: meal.items.map((it) => ({
              customFoodId: it.customFoodId,
              name: it.name,
              quantityG: it.quantityG,
              kcal: it.kcal,
              protein: it.protein,
              carbs: it.carbs,
              fat: it.fat,
              fiber: it.fiber,
              sugar: it.sugar,
            })),
          },
        },
      });
    }
    res.json({ ok: true, copied: source.length });
  }),
);

function round(n: number): number {
  return Math.round(n * 10) / 10;
}
