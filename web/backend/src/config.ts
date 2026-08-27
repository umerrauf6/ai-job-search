import path from "node:path";
import { fileURLToPath } from "node:url";
import { z } from "zod";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// backend/src -> backend -> web -> repo root
const DEFAULT_REPO_ROOT = path.resolve(__dirname, "../../..");

const EnvSchema = z.object({
  PORT: z.coerce.number().int().positive().default(3000),
  REPO_ROOT: z.string().default(DEFAULT_REPO_ROOT),
  ADMIN_PASSWORD_HASH: z.string().min(1, "ADMIN_PASSWORD_HASH is required"),
  IRON_SESSION_PASSWORD: z
    .string()
    .min(32, "IRON_SESSION_PASSWORD must be at least 32 characters"),
  // Required from Phase 1 onward: the Agent SDK's spawned `claude` subprocess
  // inherits process.env by default, so this just needs to be set in the
  // environment — nothing in our own code reads it directly.
  ANTHROPIC_API_KEY: z.string().min(1, "ANTHROPIC_API_KEY is required"),
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
});

export type AppConfig = z.infer<typeof EnvSchema> & {
  repoRoot: string;
};

let cached: AppConfig | undefined;

export function loadConfig(): AppConfig {
  if (cached) return cached;
  const parsed = EnvSchema.safeParse(process.env);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => `  - ${i.path.join(".")}: ${i.message}`).join("\n");
    throw new Error(`Invalid environment configuration:\n${issues}`);
  }
  cached = { ...parsed.data, repoRoot: path.resolve(parsed.data.REPO_ROOT) };
  return cached;
}
