import cookieParser from "cookie-parser";
import cors, { type CorsOptions } from "cors";
import express from "express";

import { env } from "./config/env";
import { errorHandler, notFound } from "./middleware/errorHandler";
import { globalLimiter } from "./middleware/rateLimit";
import routes from "./routes";

const corsOptions: CorsOptions = {
  // Credentialed requests can't use a wildcard origin, so each allowed origin
  // is echoed back explicitly.
  origin(origin, callback) {
    // Same-origin, curl, and server-to-server requests send no Origin header.
    if (!origin) return callback(null, true);
    if (env.corsOrigins.includes(origin.replace(/\/$/, ""))) return callback(null, true);
    callback(new Error(`Origin ${origin} is not allowed by CORS.`));
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
  maxAge: 86_400,
};

export function createApp() {
  const app = express();

  // Needed for correct client IPs (and therefore rate limiting) behind a proxy.
  app.set("trust proxy", env.isProduction ? 1 : false);
  app.disable("x-powered-by");

  app.use(cors(corsOptions));
  // Generous limit: admin image uploads arrive as base64 data URIs.
  app.use(express.json({ limit: "8mb" }));
  app.use(cookieParser());
  app.use(globalLimiter);

  app.get("/health", (_req, res) => {
    res.json({ status: "ok", env: env.nodeEnv, uptime: process.uptime() });
  });

  app.use("/api", routes);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
