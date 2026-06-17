import { Link } from "react-router-dom";
import { format } from "date-fns";
import { ChevronRight, Plus, TrendingUp } from "lucide-react";
import { useToday, useDashboardWeek } from "../hooks/useDashboard";
import { useLatestMetrics } from "../hooks/useMetrics";
import { useCustomFoods, useFoodMutations } from "../hooks/useFoodSearch";
import { useWeekPlan, useMealMutations } from "../hooks/useWeekPlan";
import { todayWeekStart, todayIndexIn } from "../lib/week";
import { fmt, fmt1 } from "../lib/format";
import { CalorieRing } from "../components/nutrition/CalorieRing";
import { MacroBar } from "../components/nutrition/MacroBar";
import { WeeklyStrip } from "../components/nutrition/WeeklyStrip";
import { ProteinStreak } from "../components/nutrition/ProteinStreak";
import { FullScreenSpinner } from "../components/ui/Spinner";
import type { CustomFoodDTO } from "../lib/types";

export default function Dashboard() {
  const weekStart = todayWeekStart();
  const today = useToday();
  const week = useDashboardWeek(weekStart);
  const latest = useLatestMetrics();
  const favorites = useCustomFoods(true);

  if (today.isLoading || week.isLoading) return <FullScreenSpinner />;

  const t = today.data!;
  const w = week.data!;
  const todayIdx = todayIndexIn(weekStart);
  const hasTarget = !!t.target;

  const weeklyKcalTarget = w.weeklyTarget?.kcal ?? 0;
  const weeklyConsumed = w.weekTotals.kcal;
  const weekRemaining = Math.round(weeklyKcalTarget - weeklyConsumed);
  const weightLatest = latest.data?.weightKg;

  return (
    <div className="animate-in space-y-5">
      <header className="pt-2">
        <p className="text-sm text-muted">{format(new Date(), "EEEE, MMM d")}</p>
        <h1 className="text-2xl font-extrabold">Today</h1>
      </header>

      {!hasTarget && (
        <Link to="/settings" className="card flex items-center justify-between p-4">
          <span className="text-sm">Set your daily calorie & protein targets to get started</span>
          <ChevronRight className="text-muted" size={20} />
        </Link>
      )}

      {/* Calorie ring + protein hero */}
      <section className="card flex flex-col items-center gap-5 p-5">
        <CalorieRing consumed={t.consumed.kcal} target={t.target?.kcal ?? 0} />
        <div className="w-full">
          <MacroBar
            label="Protein"
            value={t.consumed.protein}
            target={t.target?.proteinG ?? null}
            color="protein"
            hero
          />
        </div>
        <div className="grid w-full grid-cols-2 gap-3">
          <MacroBar label="Carbs" value={t.consumed.carbs} target={t.target?.carbsG ?? null} color="carbs" />
          <MacroBar label="Fat" value={t.consumed.fat} target={t.target?.fatG ?? null} color="fat" />
        </div>
      </section>

      {/* Weekly rollup */}
      <section className="card space-y-3 p-5">
        <div className="flex items-baseline justify-between">
          <h2 className="font-bold">This week</h2>
          <Link to="/plan" className="text-xs text-accent">Open planner</Link>
        </div>
        <WeeklyStrip
          perDay={w.days.map((d) => d.totals.kcal)}
          dailyTarget={w.dailyTarget?.kcal ?? 0}
          todayIndex={todayIdx}
        />
        {weeklyKcalTarget > 0 && (
          <div className="rounded-xl bg-surface-2 p-3 text-sm">
            <p className="tabular-nums">
              <span className="font-bold">{fmt(weeklyConsumed)}</span>
              <span className="text-muted"> / {fmt(weeklyKcalTarget)} kcal</span>
            </p>
            <p className="mt-0.5 text-xs text-muted">
              {weekRemaining > 0 ? (
                <>
                  <span className="text-kcal font-semibold">{fmt(weekRemaining)} kcal</span> to go
                  {w.daysRemaining > 0 && ` over ${w.daysRemaining} more day${w.daysRemaining === 1 ? "" : "s"}`}
                </>
              ) : (
                <span className="text-good font-semibold">Weekly calorie goal reached 🎯</span>
              )}
            </p>
            <p className="mt-1 text-xs text-muted tabular-nums">
              Protein this week: <span className="text-protein font-semibold">{fmt(w.weekTotals.protein)}g</span>
              {w.weeklyTarget && ` / ${fmt(w.weeklyTarget.proteinG)}g`}
            </p>
          </div>
        )}
      </section>

      <ProteinStreak days={w.proteinStreak} />

      {/* Latest weight */}
      <Link to="/metrics" className="card flex items-center justify-between p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-surface-2 text-carbs">
            <TrendingUp size={20} />
          </div>
          <div>
            <p className="text-xs text-muted">Latest weight</p>
            <p className="text-lg font-bold tabular-nums">
              {weightLatest ? `${fmt1(weightLatest.value)} kg` : "—"}
            </p>
          </div>
        </div>
        <ChevronRight className="text-muted" size={20} />
      </Link>

      {/* Quick add favorites */}
      {favorites.data && favorites.data.length > 0 && (
        <QuickAdd favorites={favorites.data} weekStart={weekStart} todayIdx={todayIdx} />
      )}
    </div>
  );
}

function QuickAdd({
  favorites,
  weekStart,
  todayIdx,
}: {
  favorites: CustomFoodDTO[];
  weekStart: string;
  todayIdx: number;
}) {
  const { data: weekData } = useWeekPlan(weekStart);
  const { addMeal, addItem } = useMealMutations(weekStart);
  useFoodMutations(); // keep cache warm

  const quickAdd = async (food: CustomFoodDTO) => {
    if (todayIdx < 0) return;
    // Find today's snack meal or create one.
    const day = weekData?.days[todayIdx];
    let snack = day?.meals.find((m) => m.mealType === "SNACK");
    let mealId = snack?.id;
    if (!mealId) {
      const created = await addMeal.mutateAsync({ dayOfWeek: todayIdx, mealType: "SNACK" });
      mealId = (created as { id: string }).id;
    }
    await addItem.mutateAsync({
      mealId,
      customFoodId: food.id,
      quantityG: food.servingSizeG || 100,
    });
  };

  return (
    <section className="space-y-2">
      <h2 className="font-bold">Quick add</h2>
      <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
        {favorites.map((f) => (
          <button
            key={f.id}
            onClick={() => quickAdd(f)}
            className="flex min-w-[120px] flex-col gap-1 rounded-xl border border-border bg-surface p-3 text-left active:scale-95 transition"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold line-clamp-2">{f.name}</span>
              <Plus size={16} className="shrink-0 text-accent" />
            </div>
            <span className="text-[11px] text-muted tabular-nums">
              {fmt(f.proteinPer100g)}g P · {fmt(f.kcalPer100g)} kcal /100g
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}
