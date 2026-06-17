import { describe, expect, it } from "vitest";
import { movingAverage, proteinStreak, scaleMacros, sumTotals } from "./nutrition.js";

describe("scaleMacros", () => {
  it("scales per-100g values to a quantity", () => {
    const r = scaleMacros(
      { kcalPer100g: 200, proteinPer100g: 20, carbsPer100g: 10, fatPer100g: 5 },
      250,
    );
    expect(r.kcal).toBe(500);
    expect(r.protein).toBe(50);
    expect(r.carbs).toBe(25);
    expect(r.fat).toBe(12.5);
  });

  it("treats missing fiber/sugar as zero", () => {
    const r = scaleMacros({ kcalPer100g: 100, proteinPer100g: 5, carbsPer100g: 0, fatPer100g: 0 }, 100);
    expect(r.fiber).toBe(0);
    expect(r.sugar).toBe(0);
  });
});

describe("sumTotals", () => {
  it("adds up meal items", () => {
    const t = sumTotals([
      { kcal: 100, protein: 10, carbs: 5, fat: 2 },
      { kcal: 200, protein: 20, carbs: 10, fat: 4, fiber: 3 },
    ]);
    expect(t.kcal).toBe(300);
    expect(t.protein).toBe(30);
    expect(t.fiber).toBe(3);
  });
});

describe("proteinStreak", () => {
  it("counts consecutive days hitting target backwards from upToDay", () => {
    // Mon..Sun protein totals; target 180
    const days = [190, 185, 200, 150, 181, 182, 0];
    // up to Fri (index 4): 181>=180, 200>=180, 185, 190 -> streak 3 (Fri,Thu? wait)
    expect(proteinStreak(days, 180, 4)).toBe(1); // Fri ok, Thu(150) breaks
    expect(proteinStreak(days, 180, 2)).toBe(3); // Wed,Tue,Mon all hit
  });

  it("returns 0 for non-positive target", () => {
    expect(proteinStreak([200], 0, 0)).toBe(0);
  });
});

describe("movingAverage", () => {
  it("returns null until the window is filled, then trailing average", () => {
    const ma = movingAverage([1, 2, 3, 4, 5], 3);
    expect(ma[0]).toBeNull();
    expect(ma[1]).toBeNull();
    expect(ma[2]).toBe(2);
    expect(ma[4]).toBe(4);
  });
});
