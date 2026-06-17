import { useMemo, useState } from "react";
import { differenceInCalendarDays } from "date-fns";
import { Plus, Trash2 } from "lucide-react";
import { useMetrics, useMetricMutations } from "../hooks/useMetrics";
import { isoToday } from "../lib/week";
import { fmt1 } from "../lib/format";
import { FullScreenSpinner } from "../components/ui/Spinner";
import { Sheet } from "../components/ui/Sheet";
import { WeightTrendChart } from "../components/charts/WeightTrendChart";
import { t, fmtDate } from "../lib/strings";
import type { BodyMetricDTO } from "../lib/types";

function movingAvg(values: (number | null)[], window: number): (number | null)[] {
  return values.map((_, i) => {
    const slice = values.slice(Math.max(0, i - window + 1), i + 1).filter((v): v is number => v != null);
    if (slice.length === 0) return null;
    return Math.round((slice.reduce((a, b) => a + b, 0) / slice.length) * 10) / 10;
  });
}

export default function Metrics() {
  const { data, isLoading } = useMetrics();
  const { create, remove } = useMetricMutations();
  const [open, setOpen] = useState(false);

  const chartData = useMemo(() => {
    if (!data) return [];
    const weights = data.map((m) => m.weightKg);
    const avg = movingAvg(weights, 3);
    return data.map((m, i) => ({
      date: m.measuredAt.slice(0, 10),
      weight: m.weightKg,
      avg: m.weightKg != null ? avg[i] : null,
    }));
  }, [data]);

  const rate = useMemo(() => computeRate(data ?? []), [data]);

  if (isLoading) return <FullScreenSpinner />;

  const latestWeight = [...(data ?? [])].reverse().find((m) => m.weightKg != null);
  const latestBf = [...(data ?? [])].reverse().find((m) => m.bodyFatPct != null);
  const latestHeight = [...(data ?? [])].reverse().find((m) => m.heightCm != null);
  const bmi =
    latestWeight?.weightKg && latestHeight?.heightCm
      ? latestWeight.weightKg / (latestHeight.heightCm / 100) ** 2
      : null;

  return (
    <div className="animate-in space-y-5">
      <header className="flex items-center justify-between pt-2">
        <h1 className="text-2xl font-extrabold">{t.metrics.title}</h1>
        <button onClick={() => setOpen(true)} className="btn-primary px-3 py-2 text-sm">
          <Plus size={16} /> {t.metrics.log}
        </button>
      </header>

      <div className="grid grid-cols-3 gap-3">
        <Stat label={t.metrics.weight} value={latestWeight?.weightKg != null ? `${fmt1(latestWeight.weightKg)}` : "—"} unit="kg" />
        <Stat label={t.metrics.bodyFat} value={latestBf?.bodyFatPct != null ? `${fmt1(latestBf.bodyFatPct)}` : "—"} unit="%" />
        <Stat label={t.metrics.bmi} value={bmi ? fmt1(bmi) : "—"} unit="" />
      </div>

      <section className="card p-4">
        <h2 className="mb-2 font-bold">{t.metrics.weightTrend}</h2>
        <WeightTrendChart data={chartData} />
        {rate && (
          <div className="mt-3 rounded-xl bg-surface-2 p-3 text-sm">
            <p>
              <span
                className={
                  rate.kgPerWeek > 0 ? "text-good font-semibold" : rate.kgPerWeek < 0 ? "text-kcal font-semibold" : ""
                }
              >
                {rate.kgPerWeek > 0 ? "+" : ""}
                {fmt1(rate.kgPerWeek)} kg / {t.metrics.perWeek}
              </span>{" "}
              <span className="text-muted">{t.metrics.overDays(rate.days)}</span>
            </p>
            <p className="mt-1 text-xs text-muted">{rate.guidance}</p>
          </div>
        )}
      </section>

      <section className="space-y-2">
        <h2 className="font-bold">{t.metrics.history}</h2>
        {(data ?? []).length === 0 && <p className="text-sm text-muted">{t.metrics.noMeasurements}</p>}
        {[...(data ?? [])].reverse().map((m) => (
          <div key={m.id} className="card flex items-center justify-between p-3">
            <div>
              <p className="text-sm font-semibold capitalize">{fmtDate(new Date(m.measuredAt), "EEE d. MMM yyyy")}</p>
              <p className="text-xs text-muted tabular-nums">
                {[
                  m.weightKg != null && `${fmt1(m.weightKg)} kg`,
                  m.bodyFatPct != null && `${fmt1(m.bodyFatPct)}% tuk`,
                  m.waistCm != null && `pas ${fmt1(m.waistCm)}`,
                ]
                  .filter(Boolean)
                  .join(" · ") || "—"}
              </p>
            </div>
            <button onClick={() => remove.mutate(m.id)} className="p-2 text-muted hover:text-fat">
              <Trash2 size={16} />
            </button>
          </div>
        ))}
      </section>

      <AddMetricSheet
        open={open}
        onClose={() => setOpen(false)}
        onSave={async (input) => {
          await create.mutateAsync(input);
          setOpen(false);
        }}
      />
    </div>
  );
}

function Stat({ label, value, unit }: { label: string; value: string; unit: string }) {
  return (
    <div className="card p-3 text-center">
      <p className="text-xl font-extrabold tabular-nums">
        {value}
        {unit && <span className="ml-0.5 text-xs font-medium text-muted">{unit}</span>}
      </p>
      <p className="text-xs text-muted">{label}</p>
    </div>
  );
}

function computeRate(data: BodyMetricDTO[]) {
  const weights = data.filter((m) => m.weightKg != null);
  if (weights.length < 2) return null;
  const first = weights[0];
  const last = weights[weights.length - 1];
  const days = differenceInCalendarDays(new Date(last.measuredAt), new Date(first.measuredAt));
  if (days <= 0) return null;
  const kgPerWeek = ((last.weightKg! - first.weightKg!) / days) * 7;

  let guidance: string;
  if (kgPerWeek >= 0.2 && kgPerWeek <= 0.5) {
    guidance = t.metrics.guidance.sweet;
  } else if (kgPerWeek > 0.5) {
    guidance = t.metrics.guidance.fast;
  } else if (kgPerWeek > 0) {
    guidance = t.metrics.guidance.slow;
  } else if (kgPerWeek === 0) {
    guidance = t.metrics.guidance.maintain;
  } else {
    guidance = t.metrics.guidance.losing;
  }
  return { kgPerWeek, days, guidance };
}

function AddMetricSheet({
  open,
  onClose,
  onSave,
}: {
  open: boolean;
  onClose: () => void;
  onSave: (input: any) => Promise<void>;
}) {
  const [form, setForm] = useState({
    measuredAt: isoToday(),
    weightKg: "",
    bodyFatPct: "",
    heightCm: "",
    waistCm: "",
    note: "",
  });

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((s) => ({ ...s, [k]: e.target.value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload: Record<string, unknown> = { measuredAt: form.measuredAt };
    for (const k of ["weightKg", "bodyFatPct", "heightCm", "waistCm"] as const) {
      if (form[k] !== "") payload[k] = Number(form[k]);
    }
    if (form.note) payload.note = form.note;
    await onSave(payload);
    setForm((s) => ({ ...s, weightKg: "", bodyFatPct: "", waistCm: "", note: "" }));
  };

  return (
    <Sheet open={open} onClose={onClose} title={t.metrics.logTitle}>
      <form onSubmit={submit} className="space-y-3">
        <label className="block">
          <span className="mb-1 block text-xs text-muted">{t.metrics.date}</span>
          <input type="date" className="input" value={form.measuredAt} onChange={set("measuredAt")} required />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <Field label={`${t.metrics.weight} (kg)`} value={form.weightKg} onChange={set("weightKg")} autoFocus />
          <Field label={`${t.metrics.bodyFat} (%)`} value={form.bodyFatPct} onChange={set("bodyFatPct")} />
          <Field label={`${t.metrics.height} (cm)`} value={form.heightCm} onChange={set("heightCm")} />
          <Field label={`${t.metrics.waist} (cm)`} value={form.waistCm} onChange={set("waistCm")} />
        </div>
        <button className="btn-primary w-full">{t.metrics.saveMeasurement}</button>
      </form>
    </Sheet>
  );
}

function Field({
  label,
  value,
  onChange,
  autoFocus,
}: {
  label: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  autoFocus?: boolean;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs text-muted">{label}</span>
      <input
        type="number"
        inputMode="decimal"
        step="any"
        min="0"
        className="input"
        value={value}
        onChange={onChange}
        autoFocus={autoFocus}
      />
    </label>
  );
}
