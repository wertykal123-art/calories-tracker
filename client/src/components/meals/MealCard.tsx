import { useState } from "react";
import { Check, Plus, Trash2 } from "lucide-react";
import { MEAL_TYPE_LABELS } from "@ct/shared";
import type { AddMealItemInput } from "@ct/shared";
import { fmt } from "../../lib/format";
import { cn } from "../ui/cn";
import { FoodSearchSheet } from "./FoodSearchSheet";
import type { PlannedMealDTO } from "../../lib/types";

interface Props {
  meal: PlannedMealDTO;
  onAddItem: (item: AddMealItemInput) => Promise<void>;
  onDeleteItem: (itemId: string) => void;
  onToggleEaten: (eaten: boolean) => void;
  onDeleteMeal: () => void;
}

const mealEmoji: Record<string, string> = {
  BREAKFAST: "🍳",
  LUNCH: "🥗",
  DINNER: "🍽️",
  SNACK: "🥤",
};

export function MealCard({ meal, onAddItem, onDeleteItem, onToggleEaten, onDeleteMeal }: Props) {
  const [sheetOpen, setSheetOpen] = useState(false);

  return (
    <div className={cn("card overflow-hidden", meal.eaten && "border-protein/40")}>
      <div className="flex items-center justify-between px-4 pt-3">
        <div className="flex items-center gap-2">
          <span className="text-lg">{mealEmoji[meal.mealType]}</span>
          <h3 className="font-bold">{MEAL_TYPE_LABELS[meal.mealType]}</h3>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold tabular-nums text-kcal">{fmt(meal.totals.kcal)}</span>
          <span className="text-xs text-muted">kcal</span>
          <button
            onClick={() => onToggleEaten(!meal.eaten)}
            className={cn(
              "ml-1 flex h-7 w-7 items-center justify-center rounded-full border transition",
              meal.eaten
                ? "border-protein bg-protein text-black"
                : "border-border text-muted hover:border-muted",
            )}
            aria-label="Mark eaten"
          >
            <Check size={15} />
          </button>
        </div>
      </div>

      <div className="mt-2 px-2">
        {meal.items.length === 0 ? (
          <p className="px-2 py-2 text-sm text-muted">No foods yet.</p>
        ) : (
          <ul>
            {meal.items.map((it) => (
              <li
                key={it.id}
                className="group flex items-center gap-2 rounded-lg px-2 py-2 hover:bg-surface-2"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{it.name}</p>
                  <p className="text-xs text-muted tabular-nums">
                    {fmt(it.quantityG)}g · {fmt(it.protein)}g P · {fmt(it.carbs)}g C · {fmt(it.fat)}g F
                  </p>
                </div>
                <span className="text-sm font-semibold tabular-nums">{fmt(it.kcal)}</span>
                <button
                  onClick={() => onDeleteItem(it.id)}
                  className="p-1 text-muted opacity-60 hover:text-fat"
                  aria-label="Remove"
                >
                  <Trash2 size={15} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="flex items-center justify-between gap-2 px-3 pb-3 pt-1">
        <button onClick={() => setSheetOpen(true)} className="btn-ghost flex-1 py-2 text-sm">
          <Plus size={16} /> Add food
        </button>
        <button
          onClick={onDeleteMeal}
          className="rounded-xl p-2 text-muted hover:text-fat"
          aria-label="Delete meal"
        >
          <Trash2 size={16} />
        </button>
      </div>

      <FoodSearchSheet open={sheetOpen} onClose={() => setSheetOpen(false)} onAdd={onAddItem} />
    </div>
  );
}
