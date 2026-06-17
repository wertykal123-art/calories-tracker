import { Router } from "express";
import { bodyMetricInputSchema } from "@ct/shared";
import { prisma } from "../db.js";
import { requireAuth } from "../middleware/auth.js";
import { validateBody } from "../middleware/validate.js";
import { asyncHandler, HttpError } from "../middleware/error.js";
import { parseDateUTC } from "../lib/week.js";

export const metricsRouter = Router();
metricsRouter.use(requireAuth);

metricsRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    const { from, to } = req.query;
    const where: Record<string, unknown> = { userId: req.userId! };
    if (typeof from === "string" || typeof to === "string") {
      where.measuredAt = {
        ...(typeof from === "string" ? { gte: parseDateUTC(from) } : {}),
        ...(typeof to === "string" ? { lte: parseDateUTC(to) } : {}),
      };
    }
    const metrics = await prisma.bodyMetric.findMany({
      where,
      orderBy: { measuredAt: "asc" },
    });
    res.json(metrics);
  }),
);

metricsRouter.get(
  "/latest",
  asyncHandler(async (req, res) => {
    const metrics = await prisma.bodyMetric.findMany({
      where: { userId: req.userId! },
      orderBy: { measuredAt: "desc" },
      take: 30,
    });
    // Most recent non-null value for each field.
    const fields = ["weightKg", "heightCm", "bodyFatPct", "waistCm", "chestCm", "armCm"] as const;
    const latest: Record<string, { value: number; measuredAt: Date } | null> = {};
    for (const f of fields) {
      const found = metrics.find((m) => m[f] != null);
      latest[f] = found ? { value: found[f] as number, measuredAt: found.measuredAt } : null;
    }
    res.json(latest);
  }),
);

metricsRouter.post(
  "/",
  validateBody(bodyMetricInputSchema),
  asyncHandler(async (req, res) => {
    const { measuredAt, ...rest } = req.body;
    const metric = await prisma.bodyMetric.create({
      data: { ...rest, measuredAt: parseDateUTC(measuredAt), userId: req.userId! },
    });
    res.status(201).json(metric);
  }),
);

metricsRouter.patch(
  "/:id",
  validateBody(bodyMetricInputSchema),
  asyncHandler(async (req, res) => {
    const existing = await prisma.bodyMetric.findFirst({
      where: { id: req.params.id, userId: req.userId! },
    });
    if (!existing) throw new HttpError(404, "Measurement not found");
    const { measuredAt, ...rest } = req.body;
    const metric = await prisma.bodyMetric.update({
      where: { id: req.params.id },
      data: { ...rest, measuredAt: parseDateUTC(measuredAt) },
    });
    res.json(metric);
  }),
);

metricsRouter.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    const existing = await prisma.bodyMetric.findFirst({
      where: { id: req.params.id, userId: req.userId! },
    });
    if (!existing) throw new HttpError(404, "Measurement not found");
    await prisma.bodyMetric.delete({ where: { id: req.params.id } });
    res.json({ ok: true });
  }),
);
