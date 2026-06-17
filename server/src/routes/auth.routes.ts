import { Router } from "express";
import { loginSchema } from "@ct/shared";
import { prisma } from "../db.js";
import { validateBody } from "../middleware/validate.js";
import { asyncHandler } from "../middleware/error.js";
import { requireAuth } from "../middleware/auth.js";
import { verifyPassword } from "../lib/password.js";
import { AUTH_COOKIE, cookieOptions, signToken } from "../lib/jwt.js";

export const authRouter = Router();

authRouter.post(
  "/login",
  validateBody(loginSchema),
  asyncHandler(async (req, res) => {
    const { email, password } = req.body;
    const user = await prisma.user.findUnique({ where: { email } });
    // Constant-ish response to avoid leaking which part failed.
    if (!user || !(await verifyPassword(password, user.passwordHash))) {
      return res.status(401).json({ error: "Invalid email or password" });
    }
    const token = signToken({ sub: user.id, email: user.email });
    res.cookie(AUTH_COOKIE, token, cookieOptions);
    res.json({ id: user.id, email: user.email });
  }),
);

authRouter.post("/logout", (_req, res) => {
  res.clearCookie(AUTH_COOKIE, { ...cookieOptions, maxAge: undefined });
  res.json({ ok: true });
});

authRouter.get(
  "/me",
  requireAuth,
  asyncHandler(async (req, res) => {
    res.json({ id: req.userId, email: req.userEmail });
  }),
);
