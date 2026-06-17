import { lazy, Suspense, useState } from "react";
import { Heart, ScanLine, Search, Star } from "lucide-react";
import type { AddMealItemInput, FoodSearchResult } from "@ct/shared";
import { Sheet } from "../ui/Sheet";
import { Spinner } from "../ui/Spinner";

// Lazy-loaded: the ZXing barcode engine is heavy and only needed on scan.
const BarcodeScanner = lazy(() =>
  import("./BarcodeScanner").then((m) => ({ default: m.BarcodeScanner })),
);
import { useCustomFoods, useFoodMutations, useFoodSearch } from "../../hooks/useFoodSearch";
import { api, ApiError } from "../../lib/api";
import { fmt } from "../../lib/format";
import { t } from "../../lib/strings";
import type { CustomFoodDTO } from "../../lib/types";
import { cn } from "../ui/cn";

interface Props {
  open: boolean;
  onClose: () => void;
  onAdd: (item: AddMealItemInput) => Promise<void> | void;
}

type Selected =
  | { kind: "off"; food: FoodSearchResult }
  | { kind: "custom"; food: CustomFoodDTO };

type Tab = "search" | "favorites" | "custom";

export function FoodSearchSheet({ open, onClose, onAdd }: Props) {
  const [tab, setTab] = useState<Tab>("search");
  const [selected, setSelected] = useState<Selected | null>(null);
  const [scanOpen, setScanOpen] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [scanLoading, setScanLoading] = useState(false);

  const close = () => {
    setSelected(null);
    setScanError(null);
    onClose();
  };

  const onBarcode = async (code: string) => {
    setScanOpen(false);
    setScanLoading(true);
    setScanError(null);
    try {
      const food = await api.get<FoodSearchResult>(`/foods/barcode/${encodeURIComponent(code)}`);
      setSelected({ kind: "off", food });
    } catch (e) {
      setScanError(e instanceof ApiError && e.status === 404 ? t.scanner.notFound : t.scanner.notFound);
    } finally {
      setScanLoading(false);
    }
  };

  return (
    <>
      <Sheet open={open} onClose={close} title={selected ? t.food.addTitle : t.food.findTitle}>
        {selected ? (
          <ServingPicker
            selected={selected}
            onBack={() => setSelected(null)}
            onConfirm={async (item) => {
              await onAdd(item);
              close();
            }}
          />
        ) : (
          <>
            <button
              onClick={() => {
                setScanError(null);
                setScanOpen(true);
              }}
              className="btn-primary mb-3 w-full"
            >
              <ScanLine size={18} /> {t.food.scan}
            </button>

            {scanLoading && (
              <div className="mb-3 flex items-center justify-center gap-2 text-sm text-muted">
                <Spinner className="h-4 w-4" /> {t.scanner.searching}
              </div>
            )}
            {scanError && <p className="mb-3 text-sm text-fat">{scanError}</p>}

            <div className="mb-4 flex gap-1 rounded-xl bg-surface-2 p-1">
              {(["search", "favorites", "custom"] as Tab[]).map((tb) => (
                <button
                  key={tb}
                  onClick={() => setTab(tb)}
                  className={cn(
                    "flex-1 rounded-lg py-2 text-sm font-medium transition",
                    tab === tb ? "bg-accent text-black" : "text-muted",
                  )}
                >
                  {tb === "search" ? t.food.tabSearch : tb === "favorites" ? t.food.tabFavorites : t.food.tabCustom}
                </button>
              ))}
            </div>
            {tab === "search" && <SearchTab onPick={(food) => setSelected({ kind: "off", food })} />}
            {tab === "favorites" && (
              <LibraryTab favoriteOnly onPick={(food) => setSelected({ kind: "custom", food })} />
            )}
            {tab === "custom" && <CustomTab onPick={(food) => setSelected({ kind: "custom", food })} />}
          </>
        )}
      </Sheet>

      {scanOpen && (
        <Suspense fallback={null}>
          <BarcodeScanner open={scanOpen} onClose={() => setScanOpen(false)} onDetected={onBarcode} />
        </Suspense>
      )}
    </>
  );
}

function SearchTab({ onPick }: { onPick: (f: FoodSearchResult) => void }) {
  const [q, setQ] = useState("");
  const { data, isFetching } = useFoodSearch(q);

  return (
    <div>
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" size={18} />
        <input
          autoFocus
          className="input pl-10"
          placeholder={t.food.searchPlaceholder}
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </div>
      <div className="mt-3 space-y-2">
        {isFetching && (
          <div className="flex justify-center py-6">
            <Spinner className="h-6 w-6" />
          </div>
        )}
        {!isFetching && q.length >= 2 && data?.length === 0 && (
          <p className="py-6 text-center text-sm text-muted">{t.food.noResults}</p>
        )}
        {data?.map((f) => (
          <button
            key={f.barcode || f.name}
            onClick={() => onPick(f)}
            className="flex w-full items-center gap-3 rounded-xl bg-surface-2 p-3 text-left active:scale-[0.99] transition"
          >
            {f.imageUrl ? (
              <img src={f.imageUrl} alt="" className="h-10 w-10 rounded-lg object-cover" />
            ) : (
              <div className="h-10 w-10 rounded-lg bg-border" />
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">{f.name}</p>
              <p className="text-xs text-muted">
                {f.brand ? `${f.brand} · ` : ""}
                {fmt(f.kcalPer100g)} kcal · {fmt(f.proteinPer100g)}g B /100g
              </p>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}

function LibraryTab({
  favoriteOnly,
  onPick,
}: {
  favoriteOnly?: boolean;
  onPick: (f: CustomFoodDTO) => void;
}) {
  const { data, isLoading } = useCustomFoods(favoriteOnly);
  const { update } = useFoodMutations();

  if (isLoading)
    return (
      <div className="flex justify-center py-6">
        <Spinner className="h-6 w-6" />
      </div>
    );
  if (!data?.length)
    return (
      <p className="py-6 text-center text-sm text-muted">
        {favoriteOnly ? t.food.noFavorites : t.food.noSaved}
      </p>
    );

  return (
    <div className="space-y-2">
      {data.map((f) => (
        <div key={f.id} className="flex items-center gap-2 rounded-xl bg-surface-2 p-3">
          <button onClick={() => onPick(f)} className="min-w-0 flex-1 text-left">
            <p className="truncate text-sm font-semibold">{f.name}</p>
            <p className="text-xs text-muted">
              {fmt(f.kcalPer100g)} kcal · {fmt(f.proteinPer100g)}g B /100g
            </p>
          </button>
          <button
            onClick={() => update.mutate({ id: f.id, isFavorite: !f.isFavorite })}
            className="p-1.5 text-muted"
            aria-label="Oblíbené"
          >
            <Star size={18} className={f.isFavorite ? "fill-accent text-accent" : ""} />
          </button>
        </div>
      ))}
    </div>
  );
}

function CustomTab({ onPick }: { onPick: (f: CustomFoodDTO) => void }) {
  const { create } = useFoodMutations();
  const [form, setForm] = useState({
    name: "",
    kcalPer100g: "",
    proteinPer100g: "",
    carbsPer100g: "",
    fatPer100g: "",
    servingSizeG: "100",
  });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const food = await create.mutateAsync({
      name: form.name,
      kcalPer100g: Number(form.kcalPer100g),
      proteinPer100g: Number(form.proteinPer100g),
      carbsPer100g: Number(form.carbsPer100g || 0),
      fatPer100g: Number(form.fatPer100g || 0),
      servingSizeG: Number(form.servingSizeG || 100),
      source: "custom",
      isFavorite: false,
    });
    onPick(food);
  };

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((s) => ({ ...s, [k]: e.target.value }));

  return (
    <div className="space-y-3">
      <p className="text-xs text-muted">{t.food.createHint}</p>
      <form onSubmit={submit} className="space-y-3">
        <input className="input" placeholder={t.food.name} value={form.name} onChange={set("name")} required />
        <div className="grid grid-cols-2 gap-2">
          <NumInput label="kcal" value={form.kcalPer100g} onChange={set("kcalPer100g")} required />
          <NumInput label={`${t.common.protein} (g)`} value={form.proteinPer100g} onChange={set("proteinPer100g")} required />
          <NumInput label={`${t.common.carbs} (g)`} value={form.carbsPer100g} onChange={set("carbsPer100g")} />
          <NumInput label={`${t.common.fat} (g)`} value={form.fatPer100g} onChange={set("fatPer100g")} />
        </div>
        <NumInput label={t.food.defaultServing} value={form.servingSizeG} onChange={set("servingSizeG")} />
        <button className="btn-primary w-full" disabled={create.isPending}>
          {create.isPending ? t.common.saving : t.food.saveAndAdd}
        </button>
      </form>
      <div className="pt-2">
        <p className="mb-2 text-xs font-medium text-muted">{t.food.orPickSaved}</p>
        <LibraryTab onPick={onPick} />
      </div>
    </div>
  );
}

function NumInput({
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
        inputMode="decimal"
        step="any"
        min="0"
        className="input py-2.5"
        value={value}
        onChange={onChange}
        required={required}
      />
    </label>
  );
}

function ServingPicker({
  selected,
  onBack,
  onConfirm,
}: {
  selected: Selected;
  onBack: () => void;
  onConfirm: (item: AddMealItemInput) => void;
}) {
  const food = selected.food;
  const defaultServing =
    selected.kind === "custom" ? selected.food.servingSizeG : (food.servingSizeG ?? 100);
  const [grams, setGrams] = useState(String(defaultServing || 100));
  const { create } = useFoodMutations();
  const [saved, setSaved] = useState(false);

  const per100 = {
    kcal: food.kcalPer100g,
    protein: food.proteinPer100g,
    carbs: food.carbsPer100g,
    fat: food.fatPer100g,
  };
  const factor = (Number(grams) || 0) / 100;
  const preview = {
    kcal: Math.round(per100.kcal * factor),
    protein: Math.round(per100.protein * factor),
    carbs: Math.round(per100.carbs * factor),
    fat: Math.round(per100.fat * factor),
  };

  const confirm = () => {
    const quantityG = Number(grams);
    if (!quantityG) return;
    if (selected.kind === "custom") {
      onConfirm({ customFoodId: selected.food.id, quantityG });
    } else {
      onConfirm({
        quantityG,
        name: food.name,
        kcalPer100g: food.kcalPer100g,
        proteinPer100g: food.proteinPer100g,
        carbsPer100g: food.carbsPer100g,
        fatPer100g: food.fatPer100g,
        fiberPer100g: (food as FoodSearchResult).fiberPer100g,
        sugarPer100g: (food as FoodSearchResult).sugarPer100g,
      });
    }
  };

  const saveToLibrary = async () => {
    if (selected.kind !== "off") return;
    await create.mutateAsync({
      name: food.name,
      brand: (food as FoodSearchResult).brand,
      barcode: (food as FoodSearchResult).barcode,
      source: "off",
      servingSizeG: defaultServing || 100,
      kcalPer100g: food.kcalPer100g,
      proteinPer100g: food.proteinPer100g,
      carbsPer100g: food.carbsPer100g,
      fatPer100g: food.fatPer100g,
      fiberPer100g: (food as FoodSearchResult).fiberPer100g,
      sugarPer100g: (food as FoodSearchResult).sugarPer100g,
      isFavorite: true,
    });
    setSaved(true);
  };

  return (
    <div className="space-y-4">
      <button onClick={onBack} className="text-sm text-accent">
        {t.food.backToSearch}
      </button>
      <div>
        <p className="text-lg font-bold">{food.name}</p>
        {selected.kind === "off" && (food as FoodSearchResult).brand && (
          <p className="text-sm text-muted">{(food as FoodSearchResult).brand}</p>
        )}
      </div>

      <label className="block">
        <span className="mb-1 block text-sm text-muted">{t.food.amountGrams}</span>
        <input
          type="number"
          inputMode="decimal"
          className="input text-lg"
          value={grams}
          onChange={(e) => setGrams(e.target.value)}
          autoFocus
        />
      </label>

      <div className="grid grid-cols-4 gap-2 rounded-xl bg-surface-2 p-3 text-center">
        <Macro label="kcal" value={preview.kcal} className="text-kcal" />
        <Macro label="B" value={preview.protein} className="text-protein" />
        <Macro label="S" value={preview.carbs} className="text-carbs" />
        <Macro label="T" value={preview.fat} className="text-fat" />
      </div>

      {selected.kind === "off" && (
        <button onClick={saveToLibrary} className="btn-ghost w-full text-sm" disabled={saved || create.isPending}>
          <Heart size={16} className={saved ? "fill-accent text-accent" : ""} />
          {saved ? t.food.savedToFavorites : t.food.saveToFavorites}
        </button>
      )}

      <button onClick={confirm} className="btn-primary w-full">
        {t.food.addToMeal}
      </button>
    </div>
  );
}

function Macro({ label, value, className }: { label: string; value: number; className?: string }) {
  return (
    <div>
      <p className={cn("text-lg font-bold tabular-nums", className)}>{value}</p>
      <p className="text-[11px] text-muted">{label}</p>
    </div>
  );
}
