import "dotenv/config";

const testDatabaseUrl = process.env.TEST_DATABASE_URL;

if (!testDatabaseUrl) {
  throw new Error("TEST_DATABASE_URL must be configured before loading auth tests.");
}

process.env.NODE_ENV = "test";
process.env.PORT = "4001";
process.env.FRONTEND_ORIGIN = "http://localhost:5173";
process.env.MAPS_PROVIDER = "mock";
process.env.DATABASE_URL = testDatabaseUrl;
process.env.JWT_ACCESS_TOKEN_SECRET =
  "test-only-authentication-secret-that-is-long-enough-to-validate";
process.env.JWT_ACCESS_TOKEN_TTL_SECONDS = "900";
process.env.REFRESH_TOKEN_TTL_DAYS = "7";
process.env.AUTH_COOKIE_SECURE = "false";
process.env.JWT_ISSUER = "movenet-api-test";
process.env.JWT_AUDIENCE = "movenet-web-test";
// API tests exercise business rules, not production request-volume thresholds.
process.env.RATE_LIMIT_AUTH_MAX = "10000";
process.env.RATE_LIMIT_API_MAX = "10000";
