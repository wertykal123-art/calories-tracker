import "dotenv/config";
import { PrismaClient, MealType } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

function mondayOf(date: Date): Date {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const diff = (d.getUTCDay() + 6) % 7;
  d.setUTCDate(d.getUTCDate() - diff);
  return d;
}

const FOODS = [
  { name: "Chicken breast, raw", kcalPer100g: 120, proteinPer100g: 23, carbsPer100g: 0, fatPer100g: 2.6, isFavorite: true },
  { name: "Rolled oats", kcalPer100g: 379, proteinPer100g: 13, carbsPer100g: 67, fatPer100g: 7, fiberPer100g: 10, isFavorite: true },
  { name: "Whey protein", kcalPer100g: 400, proteinPer100g: 80, carbsPer100g: 8, fatPer100g: 6, isFavorite: true },
  { name: "White rice, cooked", kcalPer100g: 130, proteinPer100g: 2.7, carbsPer100g: 28, fatPer100g: 0.3, isFavorite: true },
  { name: "Whole eggs", kcalPer100g: 143, proteinPer100g: 13, carbsPer100g: 0.7, fatPer100g: 9.5, isFavorite: true },
  { name: "Banana", kcalPer100g: 89, proteinPer100g: 1.1, carbsPer100g: 23, fatPer100g: 0.3, sugarPer100g: 12, isFavorite: false },
  { name: "Greek yogurt 0%", kcalPer100g: 59, proteinPer100g: 10, carbsPer100g: 3.6, fatPer100g: 0.4, isFavorite: true },
  { name: "Olive oil", kcalPer100g: 884, proteinPer100g: 0, carbsPer100g: 0, fatPer100g: 100, isFavorite: false },
];

async function main() {
  const email = process.env.ADMIN_EMAIL ?? "you@example.com";
  const password = process.env.ADMIN_PASSWORD ?? "changeme123";
  const passwordHash = await bcrypt.hash(password, 10);

  const user = await prisma.user.upsert({
    where: { email },
    update: {},
    create: { email, passwordHash },
  });
  console.log(`✔ user: ${email}`);

  // Default daily target tuned for lean muscle gain.
  const hasTarget = await prisma.dailyTarget.findFirst({ where: { userId: user.id } });
  if (!hasTarget) {
    await prisma.dailyTarget.create({
      data: { userId: user.id, kcal: 3000, proteinG: 180, carbsG: 350, fatG: 80 },
    });
    console.log("✔ default target: 3000 kcal / 180g protein");
  }

  // Custom food library.
  const foodByName = new Map<string, string>();
  for (const f of FOODS) {
    const existing = await prisma.customFood.findFirst({
      where: { userId: user.id, name: f.name },
    });
    const rec = existing
      ? existing
      : await prisma.customFood.create({ data: { ...f, userId: user.id } });
    foodByName.set(f.name, rec.id);
  }
  console.log(`✔ ${FOODS.length} foods in library`);

  // A populated sample week (current week) so every screen has data.
  const weekStart = mondayOf(new Date());
  const plan = await prisma.mealPlan.upsert({
    where: { userId_weekStart: { userId: user.id, weekStart } },
    update: {},
    create: { userId: user.id, weekStart },
  });

  const existingMeals = await prisma.plannedMeal.count({ where: { mealPlanId: plan.id } });
  if (existingMeals === 0) {
    const addMeal = async (
      dayOfWeek: number,
      mealType: MealType,
      items: { name: string; qty: number }[],
    ) => {
      const meal = await prisma.plannedMeal.create({
        data: { mealPlanId: plan.id, dayOfWeek, mealType },
      });
      for (const it of items) {
        const food = FOODS.find((f) => f.name === it.name)!;
        const factor = it.qty / 100;
        await prisma.mealItem.create({
          data: {
            plannedMealId: meal.id,
            customFoodId: foodByName.get(it.name) ?? null,
            name: it.name,
            quantityG: it.qty,
            kcal: Math.round(food.kcalPer100g * factor),
            protein: Math.round(food.proteinPer100g * factor),
            carbs: Math.round(food.carbsPer100g * factor),
            fat: Math.round(food.fatPer100g * factor),
          },
        });
      }
    };

    // Seed Mon–Wed with a realistic muscle-gain day.
    for (let d = 0; d < 3; d++) {
      await addMeal(d, MealType.BREAKFAST, [
        { name: "Rolled oats", qty: 80 },
        { name: "Whey protein", qty: 30 },
        { name: "Banana", qty: 120 },
      ]);
      await addMeal(d, MealType.LUNCH, [
        { name: "Chicken breast, raw", qty: 200 },
        { name: "White rice, cooked", qty: 250 },
        { name: "Olive oil", qty: 10 },
      ]);
      await addMeal(d, MealType.DINNER, [
        { name: "Whole eggs", qty: 150 },
        { name: "White rice, cooked", qty: 200 },
      ]);
      await addMeal(d, MealType.SNACK, [{ name: "Greek yogurt 0%", qty: 200 }]);
    }
    console.log("✔ sample meals seeded (Mon–Wed)");
  }

  // A few weight measurements for the trend chart.
  const hasMetrics = await prisma.bodyMetric.count({ where: { userId: user.id } });
  if (hasMetrics === 0) {
    const today = new Date();
    const weights = [78.0, 78.3, 78.2, 78.6, 78.9, 78.7, 79.1, 79.4];
    for (let i = 0; i < weights.length; i++) {
      const d = new Date(today);
      d.setUTCDate(d.getUTCDate() - (weights.length - 1 - i) * 4);
      await prisma.bodyMetric.create({
        data: {
          userId: user.id,
          measuredAt: new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate())),
          weightKg: weights[i],
          ...(i === 0 ? { heightCm: 180, bodyFatPct: 15 } : {}),
        },
      });
    }
    console.log("✔ sample weight history seeded");
  }

  console.log("\n🌱 Seed complete. Log in with:");
  console.log(`   ${email} / ${password}`);
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
