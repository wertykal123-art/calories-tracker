import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  useDraggable,
  useDroppable,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { ChevronLeft, ChevronRight, Copy, GripVertical } from "lucide-react";
import { MEAL_TYPE_LABELS, WEEKDAYS } from "@ct/shared";
import { useWeekPlan, useMealMutations } from "../hooks/useWeekPlan";
import { useTargets } from "../hooks/useTargets";
import { shiftWeek, todayWeekStart, weekLabel, dateForDay, todayIndexIn } from "../lib/week";
import { format } from "date-fns";
import { fmt } from "../lib/format";
import { FullScreenSpinner } from "../components/ui/Spinner";
import { cn } from "../components/ui/cn";
import type { PlannedMealDTO } from "../lib/types";

export default function WeekPlanner() {
  const [weekStart, setWeekStart] = useState(todayWeekStart());
  const week = useWeekPlan(weekStart);
  const targets = useTargets();
  const m = useMealMutations(weekStart);
  const navigate = useNavigate();
  const [dragging, setDragging] = useState<PlannedMealDTO | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 6 } }),
  );

  if (week.isLoading) return <FullScreenSpinner />;

  const w = week.data!;
  const todayIdx = todayIndexIn(weekStart);
  const weeklyTarget = targets.data?.weekly;

  const onDragStart = (e: DragStartEvent) => {
    const meal = w.days.flatMap((d) => d.meals).find((mm) => mm.id === e.active.id);
    setDragging(meal ?? null);
  };
  const onDragEnd = (e: DragEndEvent) => {
    setDragging(null);
    const overDay = e.over?.id;
    if (overDay == null) return;
    const targetDay = Number(String(overDay).replace("day-", ""));
    const meal = w.days.flatMap((d) => d.meals).find((mm) => mm.id === e.active.id);
    if (meal && meal.dayOfWeek !== targetDay) {
      m.updateMeal.mutate({ id: meal.id, dayOfWeek: targetDay });
    }
  };

  return (
    <div className="animate-in space-y-4">
      {/* Week navigator */}
      <header className="flex items-center justify-between pt-2">
        <button
          onClick={() => setWeekStart(shiftWeek(weekStart, -1))}
          className="rounded-full p-2 text-muted hover:bg-surface-2"
        >
          <ChevronLeft size={22} />
        </button>
        <div className="text-center">
          <h1 className="text-lg font-extrabold">{weekLabel(weekStart)}</h1>
          {weekStart !== todayWeekStart() ? (
            <button onClick={() => setWeekStart(todayWeekStart())} className="text-xs text-accent">
              Jump to this week
            </button>
          ) : (
            <p className="text-xs text-muted">This week</p>
          )}
        </div>
        <button
          onClick={() => setWeekStart(shiftWeek(weekStart, 1))}
          className="rounded-full p-2 text-muted hover:bg-surface-2"
        >
          <ChevronRight size={22} />
        </button>
      </header>

      {/* Week totals */}
      {weeklyTarget && (
        <section className="card p-4">
          <div className="flex items-baseline justify-between">
            <span className="text-sm font-bold">Week total</span>
            <span className="tabular-nums text-sm">
              <span className="font-extrabold text-kcal">{fmt(w.weekTotals.kcal)}</span>
              <span className="text-muted"> / {fmt(weeklyTarget.kcal)} kcal</span>
            </span>
          </div>
          <div className="mt-2 flex gap-4 text-xs text-muted tabular-nums">
            <span>
              Protein <span className="font-semibold text-protein">{fmt(w.weekTotals.protein)}</span>
              {weeklyTarget.proteinG ? ` / ${fmt(weeklyTarget.proteinG)}g` : "g"}
            </span>
          </div>
        </section>
      )}

      <p className="px-1 text-xs text-muted">
        Tap a day to edit · hold & drag a meal to move it to another day
      </p>

      {/* Days */}
      <DndContext sensors={sensors} onDragStart={onDragStart} onDragEnd={onDragEnd}>
        <div className="space-y-3">
          {w.days.map((d) => (
            <DayRow
              key={d.dayOfWeek}
              dayOfWeek={d.dayOfWeek}
              meals={d.meals}
              kcal={d.totals.kcal}
              protein={d.totals.protein}
              date={dateForDay(weekStart, d.dayOfWeek)}
              isToday={d.dayOfWeek === todayIdx}
              onOpen={() => navigate(`/plan/${weekStart}/${d.dayOfWeek}`)}
              onCopyToNextWeek={() =>
                m.copy.mutate({
                  mode: "day",
                  fromWeekStart: weekStart,
                  fromDayOfWeek: d.dayOfWeek,
                  toWeekStart: shiftWeek(weekStart, 1),
                  toDayOfWeek: d.dayOfWeek,
                })
              }
            />
          ))}
        </div>

        <DragOverlay>
          {dragging && (
            <div className="rounded-lg bg-accent px-3 py-1.5 text-sm font-semibold text-black shadow-lg">
              {MEAL_TYPE_LABELS[dragging.mealType]}
            </div>
          )}
        </DragOverlay>
      </DndContext>

      {/* Copy whole week */}
      <button
        onClick={() =>
          m.copy.mutate({
            mode: "week",
            fromWeekStart: weekStart,
            toWeekStart: shiftWeek(weekStart, 1),
          })
        }
        className="btn-ghost w-full text-sm"
      >
        <Copy size={16} /> Copy this week → next week
      </button>
    </div>
  );
}

function DayRow({
  dayOfWeek,
  meals,
  kcal,
  protein,
  date,
  isToday,
  onOpen,
  onCopyToNextWeek,
}: {
  dayOfWeek: number;
  meals: PlannedMealDTO[];
  kcal: number;
  protein: number;
  date: Date;
  isToday: boolean;
  onOpen: () => void;
  onCopyToNextWeek: () => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: `day-${dayOfWeek}` });

  return (
    <div
      ref={setNodeRef}
      className={cn(
        "card p-3 transition",
        isOver && "ring-2 ring-accent",
        isToday && "border-accent/50",
      )}
    >
      <div className="flex items-center justify-between">
        <button onClick={onOpen} className="flex items-center gap-2 text-left">
          <div
            className={cn(
              "flex h-10 w-10 flex-col items-center justify-center rounded-xl",
              isToday ? "bg-accent text-black" : "bg-surface-2",
            )}
          >
            <span className="text-[10px] font-bold leading-none">{WEEKDAYS[dayOfWeek]}</span>
            <span className="text-sm font-extrabold leading-none">{format(date, "d")}</span>
          </div>
          <div>
            <p className="text-sm font-bold tabular-nums">
              {fmt(kcal)} <span className="text-xs font-normal text-muted">kcal</span>
            </p>
            <p className="text-xs text-protein tabular-nums">{fmt(protein)}g protein</p>
          </div>
        </button>
        <button onClick={onCopyToNextWeek} className="p-2 text-muted hover:text-accent" aria-label="Copy to next week">
          <Copy size={16} />
        </button>
      </div>

      {meals.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {meals.map((meal) => (
            <MealChip key={meal.id} meal={meal} />
          ))}
        </div>
      )}
    </div>
  );
}

function MealChip({ meal }: { meal: PlannedMealDTO }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: meal.id });
  return (
    <div
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      className={cn(
        "chip cursor-grab touch-none select-none bg-surface-2 text-text active:cursor-grabbing",
        meal.eaten && "ring-1 ring-protein/50",
        isDragging && "opacity-30",
      )}
    >
      <GripVertical size={12} className="text-muted" />
      {MEAL_TYPE_LABELS[meal.mealType]}
      <span className="text-muted tabular-nums">{fmt(meal.totals.kcal)}</span>
    </div>
  );
}
