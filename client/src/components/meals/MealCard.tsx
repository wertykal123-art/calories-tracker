import { useState } from "react";
import { Check, Plus, Trash2 } from "lucide-react";
import type { AddMealItemInput } from "@ct/shared";
import { fmt } from "../../lib/format";
import { cn } from "../ui/cn";
import { FoodSearchSheet } from "./FoodSearchSheet";
import { MEAL_EMOJI, MEAL_LABELS_CS, t } from "../../lib/strings";
import type { PlannedMealDTO } from "../../lib/types";

interface Props {
  meal: PlannedMealDTO;
  onAddItem: (item: AddMealItemInput) => Promise<void>;
  onDeleteItem: (itemId: string) => void;
  onToggleEaten: (eaten: boolean) => void;
  onDeleteMeal: () => void;
}

export function MealCard({ meal, onAddItem, onDeleteItem, onToggleEaten, onDeleteMeal }: Props) {
  const [sheetOpen, setSheetOpen] = useState(false);

  return (
    <div className={cn("card overflow-hidden", meal.eaten && "border-protein/40")}>
      <div className="flex items-center justify-between px-4 pt-3">
        <div className="flex items-center gap-2">
          <span className="text-lg">{MEAL_EMOJI[meal.mealType]}</span>
          <h3 className="font-bold">{MEAL_LABELS_CS[meal.mealType]}</h3>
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
            aria-label={t.meal.markEaten}
          >
            <Check size={15} />
          </button>
        </div>
      </div>

      <div className="mt-2 px-2">
        {meal.items.length === 0 ? (
          <p className="px-2 py-2 text-sm text-muted">{t.meal.noFoods}</p>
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
                    {fmt(it.quantityG)}g · {fmt(it.protein)}g B · {fmt(it.carbs)}g S · {fmt(it.fat)}g T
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
          <Plus size={16} /> {t.meal.addFood}
        </button>
        <button
          onClick={onDeleteMeal}
          className="rounded-xl p-2 text-muted hover:text-fat"
          aria-label={t.meal.deleteMeal}
        >
          <Trash2 size={16} />
        </button>
      </div>

      <FoodSearchSheet open={sheetOpen} onClose={() => setSheetOpen(false)} onAdd={onAddItem} />
    </div>
  );
}
