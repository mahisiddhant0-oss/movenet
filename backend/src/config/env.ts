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
  GOOGLE_OAUTH_CLIENT_ID: z.string().trim().min(1).optional(),
  GOOGLE_OAUTH_CLIENT_SECRET: z.string().trim().min(1).optional(),
  GOOGLE_OAUTH_REDIRECT_URI: z.url().optional(),
  // Backward-compatible local names used before the OAuth flow was added.
  GOOGLE_CLIENT_ID: z.string().trim().min(1).optional(),
  GOOGLE_CLIENT_SECRET: z.string().trim().min(1).optional(),
  MICROSOFT_OAUTH_CLIENT_ID: z.string().trim().min(1).optional(),
  MICROSOFT_OAUTH_CLIENT_SECRET: z.string().trim().min(1).optional(),
  MICROSOFT_OAUTH_REDIRECT_URI: z.url().optional(),
  BREVO_API_KEY: z.string().trim().min(1).optional(),
  BREVO_SENDER_EMAIL: z.email().optional(),
  BREVO_SENDER_NAME: z.string().trim().min(1).max(100).optional(),
  MAPS_PROVIDER: z.enum(["mock", "google", "openstreetmap"]).default("openstreetmap"),
  GOOGLE_MAPS_API_KEY: z.string().trim().min(1).optional(),
  ROUTING_CACHE_TTL_SECONDS: z.coerce.number().int().min(60).max(86_400).default(900),
  MATCHING_MAX_PICKUP_DISTANCE_KM: z.coerce.number().positive().max(500).default(100),
  MATCHING_MAX_DELIVERY_DISTANCE_KM: z.coerce.number().positive().max(500).default(100),
  MATCHING_MAX_DETOUR_RATIO: z.coerce.number().positive().max(3).default(0.35),
  MATCHING_OPERATING_COST_PER_KM_PAISE: z.coerce.number().int().positive().max(1_000_000).default(2_500),
  MATCHING_WEIGHT_ROUTE: z.coerce.number().nonnegative().max(1).default(0.35),
  MATCHING_WEIGHT_PROFITABILITY: z.coerce.number().nonnegative().max(1).default(0.25),
  MATCHING_WEIGHT_TIME: z.coerce.number().nonnegative().max(1).default(0.2),
  MATCHING_WEIGHT_CAPACITY: z.coerce.number().nonnegative().max(1).default(0.2),
  CACHE_LIST_TTL_SECONDS: z.coerce.number().int().min(15).max(3_600).default(60),
  MATCH_CACHE_TTL_SECONDS: z.coerce.number().int().min(15).max(3_600).default(120),
  RATE_LIMIT_AUTH_MAX: z.coerce.number().int().min(3).max(100_000).default(20),
  RATE_LIMIT_AUTH_WINDOW_SECONDS: z.coerce.number().int().min(60).max(86_400).default(900),
  RATE_LIMIT_API_MAX: z.coerce.number().int().min(10).max(100_000).default(300),
  RATE_LIMIT_API_WINDOW_SECONDS: z.coerce.number().int().min(10).max(3_600).default(60),
  AI_RATE_LIMIT_MAX: z.coerce.number().int().min(1).max(10_000).default(20),
  AI_RATE_LIMIT_WINDOW_SECONDS: z.coerce.number().int().min(60).max(86_400).default(3_600),
  AI_CONVERSATION_TTL_SECONDS: z.coerce.number().int().min(300).max(604_800).default(86_400),
  AI_RESPONSE_CACHE_TTL_SECONDS: z.coerce.number().int().min(60).max(86_400).default(3_600),
  AI_DAILY_REQUEST_LIMIT: z.coerce.number().int().min(1).max(100_000).default(100)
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

const matchingWeightTotal =
  configuredEnvironment.MATCHING_WEIGHT_ROUTE +
  configuredEnvironment.MATCHING_WEIGHT_PROFITABILITY +
  configuredEnvironment.MATCHING_WEIGHT_TIME +
  configuredEnvironment.MATCHING_WEIGHT_CAPACITY;

if (matchingWeightTotal <= 0) {
  throw new Error("At least one matching score weight must be greater than zero.");
}

export const env = {
  ...configuredEnvironment,
  GOOGLE_OAUTH_CLIENT_ID:
    configuredEnvironment.GOOGLE_OAUTH_CLIENT_ID ?? configuredEnvironment.GOOGLE_CLIENT_ID,
  GOOGLE_OAUTH_CLIENT_SECRET:
    configuredEnvironment.GOOGLE_OAUTH_CLIENT_SECRET ?? configuredEnvironment.GOOGLE_CLIENT_SECRET,
  AUTH_COOKIE_SECURE: authCookieSecure,
  MATCHING_WEIGHT_TOTAL: matchingWeightTotal
};
