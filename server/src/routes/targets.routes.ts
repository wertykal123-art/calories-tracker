import { Router } from "express";
import { targetInputSchema } from "@ct/shared";
import { prisma } from "../db.js";
import { requireAuth } from "../middleware/auth.js";
import { validateBody } from "../middleware/validate.js";
import { asyncHandler, HttpError } from "../middleware/error.js";
import { getCurrentTargets } from "../lib/targets.js";

export const targetsRouter = Router();
targetsRouter.use(requireAuth);

targetsRouter.get(
  "/current",
  asyncHandler(async (req, res) => {
    const targets = await getCurrentTargets(req.userId!);
    if (!targets) throw new HttpError(404, "No targets set yet");
    res.json(targets);
  }),
);

targetsRouter.get(
  "/history",
  asyncHandler(async (req, res) => {
    const history = await prisma.dailyTarget.findMany({
      where: { userId: req.userId! },
      orderBy: { effectiveFrom: "desc" },
    });
    res.json(history);
  }),
);

targetsRouter.post(
  "/",
  validateBody(targetInputSchema),
  asyncHandler(async (req, res) => {
    const target = await prisma.dailyTarget.create({
      data: { ...req.body, userId: req.userId! },
    });
    res.status(201).json(target);
  }),
);
