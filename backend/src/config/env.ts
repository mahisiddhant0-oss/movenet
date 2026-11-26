import "dotenv/config";
import { z } from "zod";

const frontendOriginSchema = z.url().transform((value, context) => {
  const parsedUrl = new URL(value);

  if (
    (parsedUrl.protocol !== "http:" && parsedUrl.protocol !== "https:") ||
    parsedUrl.origin === "null" ||
    parsedUrl.pathname !== "/" ||
    parsedUrl.search.length > 0 ||
    parsedUrl.hash.length > 0
  ) {
    context.addIssue({
      code: "custom",
      message: "FRONTEND_ORIGIN must be a bare browser origin without a path, query, or hash."
    });

    return z.NEVER;
  }

  return parsedUrl.origin;
});

const environmentSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  FRONTEND_ORIGIN: frontendOriginSchema.default("http://localhost:5173"),
  DATABASE_URL: z.url(),
  REDIS_URL: z.url(),
  JWT_ACCESS_TOKEN_SECRET: z
    .string()
    .min(32, "JWT_ACCESS_TOKEN_SECRET must be at least 32 characters long.")
    .refine(
      (value) => !value.startsWith("replace-with-"),
      "JWT_ACCESS_TOKEN_SECRET must be replaced with a real secret."
    ),
  JWT_ACCESS_TOKEN_TTL_SECONDS: z.coerce.number().int().min(60).max(3_600).default(900),
  REFRESH_TOKEN_TTL_DAYS: z.coerce.number().int().min(1).max(30).default(7),
  AUTH_COOKIE_SECURE: z.enum(["true", "false"]).optional(),
  JWT_ISSUER: z.string().trim().min(1).default("movenet-api"),
  JWT_AUDIENCE: z.string().trim().min(1).default("movenet-web"),
  MAPS_PROVIDER: z.enum(["mock", "google"]).default("mock"),
  GOOGLE_MAPS_API_KEY: z.string().trim().min(1).optional(),
  ROUTING_CACHE_TTL_SECONDS: z.coerce.number().int().min(60).max(86_400).default(900)
});

const parsedEnvironment = environmentSchema.safeParse(process.env);

if (!parsedEnvironment.success) {
  console.error(
    "Invalid environment configuration:",
    parsedEnvironment.error.flatten().fieldErrors
  );

  throw new Error("Environment configuration is invalid.");
}

const configuredEnvironment = parsedEnvironment.data;
const authCookieSecure =
  configuredEnvironment.AUTH_COOKIE_SECURE === undefined
    ? configuredEnvironment.NODE_ENV === "production"
    : configuredEnvironment.AUTH_COOKIE_SECURE === "true";

if (configuredEnvironment.NODE_ENV === "production" && !authCookieSecure) {
  throw new Error("AUTH_COOKIE_SECURE must be true in production.");
}

if (configuredEnvironment.MAPS_PROVIDER === "google" && !configuredEnvironment.GOOGLE_MAPS_API_KEY) {
  throw new Error("GOOGLE_MAPS_API_KEY is required when MAPS_PROVIDER is google.");
}

export const env = {
  ...configuredEnvironment,
  AUTH_COOKIE_SECURE: authCookieSecure
};
