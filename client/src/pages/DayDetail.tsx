import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ChevronLeft, Plus } from "lucide-react";
import { MEAL_TYPES, type AddMealItemInput, type MealType } from "@ct/shared";
import { useWeekPlan, useMealMutations } from "../hooks/useWeekPlan";
import { useTargets } from "../hooks/useTargets";
import { dateForDay } from "../lib/week";
import { fmt } from "../lib/format";
import { FullScreenSpinner } from "../components/ui/Spinner";
import { MealCard } from "../components/meals/MealCard";
import { MacroBar } from "../components/nutrition/MacroBar";
import { Sheet } from "../components/ui/Sheet";
import { MEAL_LABELS_CS, t, fmtDate } from "../lib/strings";

export default function DayDetail() {
  const { weekStart = "", day = "0" } = useParams();
  const dayIdx = Number(day);
  const week = useWeekPlan(weekStart);
  const targets = useTargets();
  const m = useMealMutations(weekStart);
  const [addOpen, setAddOpen] = useState(false);

  if (week.isLoading) return <FullScreenSpinner />;

  const dayData = week.data!.days[dayIdx];
  const date = dateForDay(weekStart, dayIdx);
  const dailyTarget = targets.data?.daily;

  const existingTypes = new Set(dayData.meals.map((mm) => mm.mealType));

  return (
    <div className="animate-in space-y-4">
      <header className="flex items-center gap-2 pt-2">
        <Link to="/plan" className="rounded-full p-1.5 text-muted hover:bg-surface-2">
          <ChevronLeft size={22} />
        </Link>
        <div>
          <p className="text-xs text-muted capitalize">{fmtDate(date, "EEEE")}</p>
          <h1 className="text-xl font-extrabold">{fmtDate(date, "d. MMMM")}</h1>
        </div>
      </header>

      {/* Day totals vs target */}
      <section className="card space-y-3 p-4">
        <div className="flex items-baseline justify-between">
          <span className="font-bold">{t.day.dayTotal}</span>
          <span className="tabular-nums">
            <span className="text-xl font-extrabold text-kcal">{fmt(dayData.totals.kcal)}</span>
            {dailyTarget && <span className="text-sm text-muted"> / {fmt(dailyTarget.kcal)} kcal</span>}
          </span>
        </div>
        <MacroBar label={t.common.protein} value={dayData.totals.protein} target={dailyTarget?.proteinG ?? null} color="protein" />
        <div className="grid grid-cols-2 gap-3">
          <MacroBar label={t.common.carbs} value={dayData.totals.carbs} target={dailyTarget?.carbsG ?? null} color="carbs" />
          <MacroBar label={t.common.fat} value={dayData.totals.fat} target={dailyTarget?.fatG ?? null} color="fat" />
        </div>
      </section>

      <div className="space-y-3">
        {dayData.meals.map((meal) => (
          <MealCard
            key={meal.id}
            meal={meal}
            onAddItem={async (item: AddMealItemInput) => {
              await m.addItem.mutateAsync({ mealId: meal.id, ...item });
            }}
            onDeleteItem={(itemId) => m.deleteItem.mutate(itemId)}
            onToggleEaten={(eaten) => m.updateMeal.mutate({ id: meal.id, eaten })}
            onDeleteMeal={() => m.deleteMeal.mutate(meal.id)}
          />
        ))}
      </div>

      <button onClick={() => setAddOpen(true)} className="btn-ghost w-full">
        <Plus size={18} /> {t.day.addMeal}
      </button>

      <Sheet open={addOpen} onClose={() => setAddOpen(false)} title={t.day.addMealTitle}>
        <div className="grid grid-cols-2 gap-3">
          {MEAL_TYPES.map((mt: MealType) => (
            <button
              key={mt}
              onClick={() => {
                m.addMeal.mutate({ dayOfWeek: dayIdx, mealType: mt });
                setAddOpen(false);
              }}
              className="card flex flex-col items-center gap-1 p-4 active:scale-95 transition"
            >
              <span className="font-semibold">{MEAL_LABELS_CS[mt]}</span>
              {existingTypes.has(mt) && <span className="text-[11px] text-muted">{t.day.alreadyAdded}</span>}
            </button>
          ))}
        </div>
      </Sheet>
    </div>
  );
}
