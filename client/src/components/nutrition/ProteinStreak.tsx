import { Flame } from "lucide-react";

export function ProteinStreak({ days }: { days: number }) {
  const active = days > 0;
  return (
    <div className="flex items-center gap-3 rounded-2xl bg-surface border border-border p-4 shadow-card">
      <div
        className={`flex h-12 w-12 items-center justify-center rounded-full ${
          active ? "bg-kcal/20 text-kcal" : "bg-surface-2 text-muted"
        }`}
      >
        <Flame size={24} className={active ? "fill-kcal/30" : ""} />
      </div>
      <div>
        <p className="text-2xl font-extrabold leading-none tabular-nums">
          {days}
          <span className="ml-1 text-sm font-medium text-muted">
            day{days === 1 ? "" : "s"}
          </span>
        </p>
        <p className="text-xs text-muted">
          {active ? "Protein streak — keep it lit!" : "Hit your protein to start a streak"}
        </p>
      </div>
    </div>
  );
}
