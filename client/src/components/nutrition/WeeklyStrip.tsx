import { clamp } from "../../lib/format";
import { cn } from "../ui/cn";
import { WEEKDAYS_CS } from "../../lib/strings";

interface Props {
  /** kcal per day, index 0..6 (Mon..Sun) */
  perDay: number[];
  dailyTarget: number;
  todayIndex: number;
}

/** 7 mini bars showing each day's calories vs the daily target. */
export function WeeklyStrip({ perDay, dailyTarget, todayIndex }: Props) {
  return (
    <div className="flex items-end justify-between gap-1.5">
      {perDay.map((kcal, i) => {
        const pct = dailyTarget > 0 ? clamp(kcal / dailyTarget, 0, 1.2) : 0;
        const hit = dailyTarget > 0 && kcal >= dailyTarget * 0.97;
        const isToday = i === todayIndex;
        return (
          <div key={i} className="flex flex-1 flex-col items-center gap-1">
            <div className="flex h-20 w-full items-end overflow-hidden rounded-md bg-surface-2">
              <div
                className={cn(
                  "w-full rounded-md transition-all duration-500",
                  hit ? "bg-protein" : kcal > 0 ? "bg-kcal/80" : "bg-transparent",
                )}
                style={{ height: `${Math.min(pct, 1) * 100}%` }}
              />
            </div>
            <span
              className={cn(
                "text-[10px] font-medium",
                isToday ? "text-accent" : "text-muted",
              )}
            >
              {WEEKDAYS_CS[i]}
            </span>
          </div>
        );
      })}
    </div>
  );
}
