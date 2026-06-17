import { format as dfFormat } from "date-fns";
import { cs } from "date-fns/locale";
import type { MealType } from "@ct/shared";

/** Czech meal-slot labels (the shared enum stays the data contract). */
export const MEAL_LABELS_CS: Record<MealType, string> = {
  BREAKFAST: "Snídaně",
  LUNCH: "Oběd",
  DINNER: "Večeře",
  SNACK: "Svačina",
};

export const MEAL_EMOJI: Record<MealType, string> = {
  BREAKFAST: "🍳",
  LUNCH: "🥗",
  DINNER: "🍽️",
  SNACK: "🥤",
};

/** Monday-first weekday abbreviations. */
export const WEEKDAYS_CS = ["Po", "Út", "St", "Čt", "Pá", "So", "Ne"] as const;

/** Format a date with the Czech locale. */
export function fmtDate(date: Date | number, pattern: string): string {
  return dfFormat(date, pattern, { locale: cs });
}

/** All UI copy, in Czech. */
export const t = {
  appName: "Macros",
  tagline: "Naplánuj týden. Splň bílkoviny. Buduj svaly.",

  nav: { home: "Přehled", plan: "Plán", metrics: "Míry", settings: "Nastavení" },

  common: {
    email: "E-mail",
    password: "Heslo",
    save: "Uložit",
    saving: "Ukládám…",
    saved: "Uloženo ✓",
    add: "Přidat",
    back: "Zpět",
    protein: "Bílkoviny",
    carbs: "Sacharidy",
    fat: "Tuky",
    calories: "Kalorie",
    kcal: "kcal",
    grams: "g",
    none: "—",
  },

  login: {
    signIn: "Přihlásit se",
    signingIn: "Přihlašuji…",
    error: "Něco se pokazilo",
  },

  dashboard: {
    today: "Dnes",
    setTargets: "Nastav si denní cíl kalorií a bílkovin a můžeš začít",
    thisWeek: "Tento týden",
    openPlanner: "Otevřít plán",
    weekGoalReached: "Týdenní cíl kalorií splněn 🎯",
    toGo: "zbývá",
    overDays: (kcal: string, days: number) =>
      `${kcal} kcal zbývá${days > 0 ? ` na ${days} ${days === 1 ? "zbývající den" : days < 5 ? "zbývající dny" : "zbývajících dnů"}` : ""}`,
    proteinThisWeek: "Bílkoviny tento týden",
    latestWeight: "Poslední váha",
    quickAdd: "Rychlé přidání",
  },

  ring: {
    toGo: "zbývá",
    kcalToGo: "kcal zbývá",
    onTarget: "splněno",
    nice: "Super",
    over: "překročeno",
  },

  macro: { toGo: "zbývá", hit: "Cíl splněn 💪" },

  streak: {
    days: (n: number) => (n === 1 ? "den" : n < 5 ? "dny" : "dnů"),
    active: "Série bílkovin — udrž ji!",
    inactive: "Splň bílkoviny a začni sérii",
  },

  planner: {
    jumpToThisWeek: "Přejít na tento týden",
    thisWeek: "Tento týden",
    weekTotal: "Týden celkem",
    hint: "Klepni na den pro úpravu · podrž a přetáhni jídlo na jiný den",
    copyToNextWeek: "Kopírovat tento týden → příští týden",
    copyDayAria: "Kopírovat do příštího týdne",
  },

  day: {
    dayTotal: "Den celkem",
    addMeal: "Přidat jídlo",
    addMealTitle: "Přidat chod",
    alreadyAdded: "už přidáno",
  },

  meal: {
    addFood: "Přidat potravinu",
    noFoods: "Zatím žádné potraviny.",
    deleteMeal: "Smazat chod",
    markEaten: "Označit jako snědené",
  },

  food: {
    findTitle: "Najít potravinu",
    addTitle: "Přidat potravinu",
    tabSearch: "Hledat",
    tabFavorites: "Oblíbené",
    tabCustom: "Vlastní",
    scan: "Skenovat",
    searchPlaceholder: "Hledej potraviny (např. jogurt, rýže)…",
    noResults: "Nic nenalezeno. Zkus záložku Vlastní.",
    noFavorites: "Zatím žádné oblíbené — označ potraviny hvězdičkou.",
    noSaved: "Zatím žádné uložené potraviny.",
    createHint: "Vytvoř potravinu (hodnoty na 100 g).",
    name: "Název",
    defaultServing: "Výchozí porce (g)",
    saveAndAdd: "Uložit a přidat",
    orPickSaved: "Nebo vyber z uložených potravin",
    backToSearch: "← Zpět na hledání",
    amountGrams: "Množství (gramy)",
    saveToFavorites: "Uložit do oblíbených",
    savedToFavorites: "Uloženo do oblíbených",
    addToMeal: "Přidat do jídla",
  },

  scanner: {
    title: "Naskenuj čárový kód",
    hint: "Namiř foťák na čárový kód produktu",
    searching: "Hledám produkt…",
    notFound: "Produkt nenalezen v databázi. Přidej ho ručně přes Vlastní.",
    denied: "Přístup k fotoaparátu byl zamítnut. Povol ho v nastavení prohlížeče.",
    noCamera: "Fotoaparát není dostupný.",
    cancel: "Zrušit",
  },

  metrics: {
    title: "Míry",
    log: "Přidat",
    weight: "Váha",
    bodyFat: "Tělesný tuk",
    bmi: "BMI",
    weightTrend: "Vývoj váhy",
    needTwo: "Zaznamenej aspoň dvě vážení a uvidíš trend.",
    avg7: "7denní průměr",
    history: "Historie",
    noMeasurements: "Zatím žádné záznamy.",
    logTitle: "Zaznamenat míru",
    date: "Datum",
    height: "Výška",
    waist: "Pas",
    saveMeasurement: "Uložit záznam",
    perWeek: "za týden",
    overDays: (n: number) => `za ${n} dní`,
    guidance: {
      sweet: "Přesně v ideálním pásmu pro nabírání svalů. 💪",
      fast: "Nabíráš rychle — zvaž mírné snížení kalorií, ať zůstaneš vyrýsovaný.",
      slow: "Pomalý nárůst. Přidej kalorie, pokud chceš růst rychleji.",
      maintain: "Držíš váhu. Přidej malý přebytek, ať rosteš.",
      losing: "Hubneš — jez více, abys měl palivo pro růst svalů.",
    },
  },

  settings: {
    title: "Nastavení",
    dailyTargets: "Denní cíle",
    weeklyAuto: "Týdenní cíl (automaticky)",
    saveTargets: "Uložit cíle",
    proteinCalc: "Kalkulačka bílkovin",
    proteinCalcHint: "Pro nabírání svalů ~1,6–2,2 g bílkovin na kg hmotnosti.",
    bodyweight: "Hmotnost (kg)",
    perKg: "g / kg",
    suggested: "Doporučeno",
    useThis: "Použít",
    perDay: "/ den",
    foodLibrary: "Knihovna potravin",
    installApp: "Nainstalovat aplikaci",
    signOut: "Odhlásit se",
    footer: "Macros · pro tvé gains 💪",
  },
} as const;
