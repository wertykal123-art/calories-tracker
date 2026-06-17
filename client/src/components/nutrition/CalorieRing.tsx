import { fmt, clamp } from "../../lib/format";
import { t } from "../../lib/strings";

interface Props {
  consumed: number;
  target: number;
  size?: number;
}

/**
 * Calories-remaining ring. Encouraging when UNDER target (muscle gain = eat
 * enough): amber while building toward goal, lime/green at goal, gentle red only
 * when well over.
 */
export function CalorieRing({ consumed, target, size = 200 }: Props) {
  const pct = target > 0 ? consumed / target : 0;
  const remaining = Math.round(target - consumed);

  const stroke = 16;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const progress = clamp(pct, 0, 1);
  const offset = c * (1 - progress);

  let color = "#ffb454"; // amber: under target, keep eating
  let stateLabel: string = t.ring.toGo;
  let stateValue: string = fmt(Math.max(0, remaining));
  if (pct >= 0.97 && pct <= 1.08) {
    color = "#c2f04a"; // on target
    stateLabel = t.ring.onTarget;
    stateValue = t.ring.nice;
  } else if (pct > 1.08) {
    color = "#f78da7"; // over
    stateLabel = t.ring.over;
    stateValue = fmt(Math.abs(remaining));
  }

  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} stroke="#262b35" strokeWidth={stroke} fill="none" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={color}
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={offset}
          style={{ transition: "stroke-dashoffset 0.6s cubic-bezier(0.16,1,0.3,1), stroke 0.4s" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-4xl font-extrabold tabular-nums">{stateValue}</span>
        <span className="text-sm text-muted">{stateLabel === t.ring.toGo ? t.ring.kcalToGo : stateLabel}</span>
        <span className="mt-1 text-xs text-muted tabular-nums">
          {fmt(consumed)} / {fmt(target)}
        </span>
      </div>
    </div>
  );
}
