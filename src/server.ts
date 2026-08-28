import { createApp } from "./app";
import { connectDatabase, disconnectDatabase } from "./config/db";
import { env } from "./config/env";

async function start() {
  await connectDatabase();

  // 0.0.0.0 is required behind Render's proxy: binding a specific interface
  // (or localhost only) makes the service unreachable from the edge.
  const server = createApp().listen(env.port, "0.0.0.0", () => {
    console.log(`[api] listening on http://0.0.0.0:${env.port} (${env.nodeEnv})`);
    console.log(`[api] allowed origins: ${env.corsOrigins.join(", ")}`);
  });

  const shutdown = (signal: string) => {
    console.log(`\n[api] ${signal} received — shutting down.`);
    server.close(() => {
      void disconnectDatabase().finally(() => process.exit(0));
    });
  };

  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
}

start().catch((error: unknown) => {
  console.error("[api] failed to start:", error instanceof Error ? error.message : error);
  process.exit(1);
});
