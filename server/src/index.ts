import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";
import helmet from "helmet";
import cors from "cors";
import cookieParser from "cookie-parser";
import rateLimit from "express-rate-limit";
import { env, isProd } from "./env.js";
import { errorHandler } from "./middleware/error.js";
import { authRouter } from "./routes/auth.routes.js";
import { foodsRouter } from "./routes/foods.routes.js";
import { mealsRouter } from "./routes/meals.routes.js";
import { metricsRouter } from "./routes/metrics.routes.js";
import { targetsRouter } from "./routes/targets.routes.js";
import { dashboardRouter } from "./routes/dashboard.routes.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const app = express();
app.set("trust proxy", 1);

app.use(
  helmet({
    contentSecurityPolicy: false, // SPA + external food images; tighten later if desired
  }),
);
app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());

if (!isProd) {
  app.use(cors({ origin: env.CORS_ORIGIN, credentials: true }));
}

// Throttle auth attempts.
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 50 });

app.get("/api/health", (_req, res) => res.json({ ok: true, ts: Date.now() }));

app.use("/api/auth", authLimiter, authRouter);
app.use("/api/foods", foodsRouter);
app.use("/api/meals", mealsRouter);
app.use("/api/metrics", metricsRouter);
app.use("/api/targets", targetsRouter);
app.use("/api/dashboard", dashboardRouter);

// Serve the built SPA in production.
if (isProd) {
  const dist = path.resolve(__dirname, "../../client/dist");
  app.use(express.static(dist));
  app.get("*", (_req, res) => res.sendFile(path.join(dist, "index.html")));
}

app.use(errorHandler);

app.listen(env.PORT, () => {
  console.log(`🚀 API listening on http://localhost:${env.PORT} (${env.NODE_ENV})`);
});
