import { env } from "../env.js";
import type { FoodSearchResult } from "@ct/shared";

// Modern "search-a-licious" endpoint — the legacy cgi/search.pl is heavily
// rate-limited (503s) for unauthenticated use.
const SEARCH_URL = "https://search.openfoodfacts.org/search";
const PRODUCT_URL = "https://world.openfoodfacts.org/api/v2/product";

// Tiny in-memory cache to avoid hammering OFF for repeated queries.
const cache = new Map<string, { at: number; data: FoodSearchResult[] }>();
const TTL_MS = 10 * 60 * 1000;

const headers = { "User-Agent": env.OFF_USER_AGENT };

function num(v: unknown): number | undefined {
  const n = typeof v === "string" ? parseFloat(v) : (v as number);
  return Number.isFinite(n) ? n : undefined;
}

function normalize(p: any): FoodSearchResult | null {
  const n = p?.nutriments ?? {};
  const kcal = num(n["energy-kcal_100g"]);
  const protein = num(n.proteins_100g);
  const carbs = num(n.carbohydrates_100g);
  const fat = num(n.fat_100g);
  // Require at least energy + protein to be useful for a muscle-gain tracker.
  if (kcal == null || protein == null) return null;
  const name: string = p.product_name || p.generic_name || "";
  if (!name.trim()) return null;
  // `brands` may be a comma string (v2) or an array (search-a-licious).
  const brand = Array.isArray(p.brands)
    ? p.brands[0]
    : p.brands
      ? String(p.brands).split(",")[0].trim()
      : undefined;
  return {
    barcode: String(p.code ?? ""),
    name: name.trim(),
    brand,
    imageUrl: p.image_small_url || p.image_front_small_url || undefined,
    servingSizeG: num(p.serving_quantity),
    kcalPer100g: kcal,
    proteinPer100g: protein,
    carbsPer100g: carbs ?? 0,
    fatPer100g: fat ?? 0,
    fiberPer100g: num(n.fiber_100g),
    sugarPer100g: num(n.sugars_100g),
  };
}

const FIELDS =
  "code,product_name,generic_name,brands,image_small_url,serving_quantity,nutriments";
const CZECH_FILTER = 'countries_tags:"en:czech-republic"';

/** One search-a-licious request, normalized. `czOnly` appends the Czech filter. */
async function runSearch(q: string, czOnly: boolean): Promise<FoodSearchResult[]> {
  const url = new URL(SEARCH_URL);
  url.searchParams.set("q", czOnly ? `${q} ${CZECH_FILTER}` : q);
  url.searchParams.set("lang", "cs"); // prefer Czech product names when available
  url.searchParams.set("page_size", "25");
  url.searchParams.set("fields", FIELDS);

  const res = await fetch(url, { headers, signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`Open Food Facts search failed (${res.status})`);
  const json: any = await res.json();
  return (json.hits ?? [])
    .map(normalize)
    .filter((x: FoodSearchResult | null): x is FoodSearchResult => x !== null);
}

/**
 * Czech-first search with global fallback: return Czech-store products first, and
 * if there are few of them, append non-duplicate global results.
 */
export async function searchFoods(query: string): Promise<FoodSearchResult[]> {
  const q = query.trim().toLowerCase();
  if (q.length < 2) return [];

  const cached = cache.get(q);
  if (cached && Date.now() - cached.at < TTL_MS) return cached.data;

  const czech = await runSearch(q, true);
  let results = czech;

  if (czech.length < 8) {
    const global = await runSearch(q, false);
    const seen = new Set(czech.map((r) => r.barcode).filter(Boolean));
    const extra = global.filter((r) => !r.barcode || !seen.has(r.barcode));
    results = [...czech, ...extra];
  }

  cache.set(q, { at: Date.now(), data: results });
  return results;
}

export async function getByBarcode(code: string): Promise<FoodSearchResult | null> {
  const url = `${PRODUCT_URL}/${encodeURIComponent(code)}.json?lc=cs`;
  const res = await fetch(url, { headers, signal: AbortSignal.timeout(8000) });
  if (!res.ok) return null;
  const json: any = await res.json();
  if (json.status !== 1 || !json.product) return null;
  return normalize({ ...json.product, code });
}
