import path from "node:path";
import Fastify from "fastify";
import fastifyCookie from "@fastify/cookie";
import fastifyStatic from "@fastify/static";
import fastifyRateLimit from "@fastify/rate-limit";
import { loadConfig } from "./config.js";
import authPlugin from "./auth/plugin.js";
import authRoutes from "./routes/auth.routes.js";
import trackerRoutes from "./routes/tracker.routes.js";
import jobsRoutes from "./routes/jobs.routes.js";
import scrapeRoutes from "./routes/scrape.routes.js";
import rankRoutes from "./routes/rank.routes.js";
import htmlReportRoutes from "./routes/htmlReport.routes.js";
import filesRoutes from "./routes/files.routes.js";
import applyRoutes from "./routes/apply.routes.js";
import setupRoutes from "./routes/setup.routes.js";
import outcomeRoutes from "./routes/outcome.routes.js";
import resetRoutes from "./routes/reset.routes.js";
import interviewRoutes from "./routes/interview.routes.js";
import expandRoutes from "./routes/expand.routes.js";

const config = loadConfig();

const app = Fastify({
  logger: {
    level: config.NODE_ENV === "production" ? "info" : "debug",
    // Never log request bodies: the login route carries a password, and later
    // routes will carry job-posting text / personal profile data.
    redact: ["req.body", "req.headers.cookie"],
  },
});

await app.register(fastifyCookie);
await app.register(fastifyRateLimit, { global: false });
await app.register(authPlugin);

await app.register(authRoutes);
await app.register(trackerRoutes);
await app.register(jobsRoutes);
await app.register(scrapeRoutes);
await app.register(rankRoutes);
await app.register(htmlReportRoutes);
await app.register(filesRoutes);
await app.register(applyRoutes);
await app.register(setupRoutes);
await app.register(outcomeRoutes);
await app.register(resetRoutes);
await app.register(interviewRoutes);
await app.register(expandRoutes);

app.get("/api/health", async () => ({ ok: true }));

// Serve the built React SPA. In dev, the frontend runs on its own Vite server
// (see web/frontend) and proxies /api to this server instead of hitting this block.
const frontendDist = path.resolve(config.repoRoot, "web/frontend/dist");
await app.register(fastifyStatic, {
  root: frontendDist,
  wildcard: false,
});
app.setNotFoundHandler((req, reply) => {
  if (req.url.startsWith("/api/")) {
    return reply.code(404).send({ error: "not_found" });
  }
  return reply.sendFile("index.html");
});

app
  .listen({ port: config.PORT, host: "0.0.0.0" })
  .then(() => app.log.info(`listening on :${config.PORT}`))
  .catch((err) => {
    app.log.error(err);
    process.exit(1);
  });
