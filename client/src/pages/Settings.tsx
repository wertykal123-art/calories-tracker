import { useEffect, useState } from "react";
import { Download, LogOut, Star, Trash2 } from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import { useTargets, useSaveTarget } from "../hooks/useTargets";
import { useCustomFoods, useFoodMutations } from "../hooks/useFoodSearch";
import { fmt } from "../lib/format";
import { t } from "../lib/strings";

export default function Settings() {
  const { user, logout } = useAuth();
  const { data: targets } = useTargets();
  const saveTarget = useSaveTarget();
  const foods = useCustomFoods();
  const { update, remove } = useFoodMutations();

  const [form, setForm] = useState({ kcal: "", proteinG: "", carbsG: "", fatG: "" });
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (targets?.daily) {
      setForm({
        kcal: String(targets.daily.kcal),
        proteinG: String(targets.daily.proteinG),
        carbsG: targets.daily.carbsG != null ? String(targets.daily.carbsG) : "",
        fatG: targets.daily.fatG != null ? String(targets.daily.fatG) : "",
      });
    }
  }, [targets]);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm((s) => ({ ...s, [k]: e.target.value }));
    setSaved(false);
  };

  const weekly = {
    kcal: (Number(form.kcal) || 0) * 7,
    proteinG: (Number(form.proteinG) || 0) * 7,
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    await saveTarget.mutateAsync({
      kcal: Number(form.kcal),
      proteinG: Number(form.proteinG),
      carbsG: form.carbsG ? Number(form.carbsG) : undefined,
      fatG: form.fatG ? Number(form.fatG) : undefined,
    });
    setSaved(true);
  };

  const installPrompt = useInstallPrompt();

  return (
    <div className="animate-in space-y-5">
      <header className="pt-2">
        <h1 className="text-2xl font-extrabold">{t.settings.title}</h1>
        {user && <p className="text-sm text-muted">{user.email}</p>}
      </header>

      {/* Targets */}
      <section className="card space-y-3 p-5">
        <h2 className="font-bold">{t.settings.dailyTargets}</h2>
        <form onSubmit={submit} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <TargetField label={t.common.calories} value={form.kcal} onChange={set("kcal")} required />
            <TargetField label={`${t.common.protein} (g)`} value={form.proteinG} onChange={set("proteinG")} required />
            <TargetField label={`${t.common.carbs} (g)`} value={form.carbsG} onChange={set("carbsG")} />
            <TargetField label={`${t.common.fat} (g)`} value={form.fatG} onChange={set("fatG")} />
          </div>
          <div className="rounded-xl bg-surface-2 p-3 text-sm">
            <p className="text-xs text-muted">{t.settings.weeklyAuto}</p>
            <p className="tabular-nums">
              <span className="font-bold text-kcal">{fmt(weekly.kcal)}</span> kcal ·{" "}
              <span className="font-bold text-protein">{fmt(weekly.proteinG)}g</span> {t.common.protein.toLowerCase()}
            </p>
          </div>
          <button className="btn-primary w-full" disabled={saveTarget.isPending}>
            {saveTarget.isPending ? t.common.saving : saved ? t.common.saved : t.settings.saveTargets}
          </button>
        </form>
      </section>

      <ProteinCalculator
        onApply={(p) => {
          setForm((s) => ({ ...s, proteinG: String(p) }));
          setSaved(false);
        }}
      />

      {/* Food library */}
      <section className="space-y-2">
        <h2 className="font-bold">{t.settings.foodLibrary}</h2>
        {foods.data?.length === 0 && <p className="text-sm text-muted">{t.food.noSaved}</p>}
        <div className="space-y-2">
          {foods.data?.map((f) => (
            <div key={f.id} className="card flex items-center gap-2 p-3">
              <button
                onClick={() => update.mutate({ id: f.id, isFavorite: !f.isFavorite })}
                className="p-1 text-muted"
              >
                <Star size={18} className={f.isFavorite ? "fill-accent text-accent" : ""} />
              </button>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{f.name}</p>
                <p className="text-xs text-muted tabular-nums">
                  {fmt(f.kcalPer100g)} kcal · {fmt(f.proteinPer100g)}g B /100g
                </p>
              </div>
              <button onClick={() => remove.mutate(f.id)} className="p-1.5 text-muted hover:text-fat">
                <Trash2 size={16} />
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* App actions */}
      <section className="space-y-2">
        {installPrompt.canInstall && (
          <button onClick={installPrompt.promptInstall} className="btn-ghost w-full">
            <Download size={18} /> {t.settings.installApp}
          </button>
        )}
        <button onClick={() => logout.mutate()} className="btn-ghost w-full text-fat">
          <LogOut size={18} /> {t.settings.signOut}
        </button>
      </section>

      <p className="pb-2 text-center text-xs text-muted">{t.settings.footer}</p>
    </div>
  );
}

function TargetField({
  label,
  value,
  onChange,
  required,
}: {
  label: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  required?: boolean;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs text-muted">{label}</span>
      <input
        type="number"
        inputMode="numeric"
        min="0"
        className="input"
        value={value}
        onChange={onChange}
        required={required}
      />
    </label>
  );
}

function ProteinCalculator({ onApply }: { onApply: (proteinG: number) => void }) {
  const [bw, setBw] = useState("");
  const [perKg, setPerKg] = useState("2");
  const result = Math.round((Number(bw) || 0) * (Number(perKg) || 0));

  return (
    <section className="card space-y-3 p-5">
      <h2 className="font-bold">{t.settings.proteinCalc}</h2>
      <p className="text-xs text-muted">{t.settings.proteinCalcHint}</p>
      <div className="grid grid-cols-2 gap-3">
        <label className="block">
          <span className="mb-1 block text-xs text-muted">{t.settings.bodyweight}</span>
          <input
            type="number"
            inputMode="decimal"
            className="input"
            value={bw}
            onChange={(e) => setBw(e.target.value)}
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs text-muted">{t.settings.perKg}</span>
          <input
            type="number"
            inputMode="decimal"
            step="0.1"
            className="input"
            value={perKg}
            onChange={(e) => setPerKg(e.target.value)}
          />
        </label>
      </div>
      {result > 0 && (
        <div className="flex items-center justify-between rounded-xl bg-surface-2 p-3">
          <span className="text-sm">
            {t.settings.suggested}: <span className="font-bold text-protein">{result}g</span> {t.settings.perDay}
          </span>
          <button onClick={() => onApply(result)} className="text-sm font-semibold text-accent">
            {t.settings.useThis}
          </button>
        </div>
      )}
    </section>
  );
}

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
}

function useInstallPrompt() {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);
  return {
    canInstall: !!deferred,
    promptInstall: async () => {
      await deferred?.prompt();
      setDeferred(null);
    },
  };
}
