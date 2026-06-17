import { fmt, clamp } from "../../lib/format";
import { cn } from "../ui/cn";
import { t } from "../../lib/strings";

interface Props {
  label: string;
  value: number;
  target?: number | null;
  unit?: string;
  color: string;
  hero?: boolean;
}

const colorMap: Record<string, string> = {
  protein: "bg-protein",
  carbs: "bg-carbs",
  fat: "bg-fat",
  kcal: "bg-kcal",
};

export function MacroBar({ label, value, target, unit = "g", color, hero }: Props) {
  const pct = target && target > 0 ? clamp(value / target, 0, 1) : 0;
  const remaining = target ? Math.round(target - value) : null;

  return (
    <div className={cn(hero && "rounded-xl bg-surface-2 p-3")}>
      <div className="flex items-baseline justify-between">
        <span className={cn("font-semibold", hero ? "text-base" : "text-sm")}>{label}</span>
        <span className="tabular-nums text-sm">
          <span className={cn(hero && "text-lg font-bold")}>{fmt(value)}</span>
          {target != null && <span className="text-muted"> / {fmt(target)}{unit}</span>}
        </span>
      </div>
      <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-surface-2">
        <div
          className={cn("h-full rounded-full transition-all duration-500", colorMap[color] ?? "bg-accent")}
          style={{ width: `${pct * 100}%` }}
        />
      </div>
      {hero && remaining != null && (
        <p className="mt-1.5 text-xs text-muted">
          {remaining > 0 ? (
            <>
              <span className="text-protein font-semibold">{fmt(remaining)}{unit}</span> {t.macro.toGo}
            </>
          ) : (
            <span className="text-good font-semibold">{t.macro.hit}</span>
          )}
        </p>
      )}
    </div>
  );
}
