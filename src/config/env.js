import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "production", "test"])
    .default("development"),

  PORT: z.coerce.number().int().positive().default(5000),

  MONGODB_URI: z.string().min(1, "MONGODB_URI is required"),

  JWT_SECRET: z
    .string()
    .regex(
      /^[a-fA-F0-9]{64,}$/,
      "JWT_SECRET must contain at least 64 hexadecimal characters",
    ),

  JWT_EXPIRES_IN: z.string().min(1).default("1d"),

  BCRYPT_SALT_ROUNDS: z.coerce.number().int().min(10).max(15).default(12),

  CLIENT_ORIGIN: z
    .string()
    .url()
    .default("http://localhost:3000")
    .transform((value) => new URL(value).origin),

  LOG_LEVEL: z
    .enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"])
    .default("info"),

  TRUST_PROXY_HOPS: z.coerce.number().int().min(0).max(5).default(0),
});

const result = envSchema.safeParse(process.env);

if (!result.success) {
  process.stderr.write(
    `Invalid environment configuration:\n${JSON.stringify(
      z.treeifyError(result.error),
      null,
      2,
    )}\n`,
  );

  process.exit(1);
}

export const env = Object.freeze(result.data);
