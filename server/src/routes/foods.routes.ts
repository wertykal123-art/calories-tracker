import { Router } from "express";
import { customFoodInputSchema, customFoodUpdateSchema } from "@ct/shared";
import { prisma } from "../db.js";
import { requireAuth } from "../middleware/auth.js";
import { validateBody } from "../middleware/validate.js";
import { asyncHandler, HttpError } from "../middleware/error.js";
import { getByBarcode, searchFoods } from "../lib/offClient.js";

export const foodsRouter = Router();
foodsRouter.use(requireAuth);

// ── Open Food Facts proxy ───────────────────────────────────
foodsRouter.get(
  "/search",
  asyncHandler(async (req, res) => {
    const q = String(req.query.q ?? "");
    const results = await searchFoods(q);
    res.json(results);
  }),
);

foodsRouter.get(
  "/barcode/:code",
  asyncHandler(async (req, res) => {
    const product = await getByBarcode(req.params.code);
    if (!product) throw new HttpError(404, "Product not found");
    res.json(product);
  }),
);

// ── Custom food library ─────────────────────────────────────
foodsRouter.get(
  "/custom",
  asyncHandler(async (req, res) => {
    const favorite = req.query.favorite === "true";
    const foods = await prisma.customFood.findMany({
      where: { userId: req.userId!, ...(favorite ? { isFavorite: true } : {}) },
      orderBy: [{ isFavorite: "desc" }, { name: "asc" }],
    });
    res.json(foods);
  }),
);

foodsRouter.post(
  "/custom",
  validateBody(customFoodInputSchema),
  asyncHandler(async (req, res) => {
    const food = await prisma.customFood.create({
      data: { ...req.body, userId: req.userId! },
    });
    res.status(201).json(food);
  }),
);

foodsRouter.patch(
  "/custom/:id",
  validateBody(customFoodUpdateSchema),
  asyncHandler(async (req, res) => {
    const existing = await prisma.customFood.findFirst({
      where: { id: req.params.id, userId: req.userId! },
    });
    if (!existing) throw new HttpError(404, "Food not found");
    const food = await prisma.customFood.update({
      where: { id: req.params.id },
      data: req.body,
    });
    res.json(food);
  }),
);

foodsRouter.delete(
  "/custom/:id",
  asyncHandler(async (req, res) => {
    const existing = await prisma.customFood.findFirst({
      where: { id: req.params.id, userId: req.userId! },
    });
    if (!existing) throw new HttpError(404, "Food not found");
    await prisma.customFood.delete({ where: { id: req.params.id } });
    res.json({ ok: true });
  }),
);
