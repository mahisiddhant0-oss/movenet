import "dotenv/config";
import { Client } from "pg";

const testDatabaseUrl = process.env.TEST_DATABASE_URL;

if (!testDatabaseUrl) {
  throw new Error("TEST_DATABASE_URL must be configured before running auth tests.");
}

const parsedTestDatabaseUrl = new URL(testDatabaseUrl);
const testDatabaseName = decodeURIComponent(
  parsedTestDatabaseUrl.pathname.replace(/^\//, "")
);

if (!/^[a-zA-Z0-9_]+$/.test(testDatabaseName)) {
  throw new Error("TEST_DATABASE_URL must use a simple local test database name.");
}

parsedTestDatabaseUrl.pathname = "/postgres";
parsedTestDatabaseUrl.search = "";

const adminClient = new Client({
  connectionString: parsedTestDatabaseUrl.toString()
});

try {
  await adminClient.connect();

  const existingDatabase = await adminClient.query<{ exists: boolean }>(
    "SELECT EXISTS (SELECT 1 FROM pg_database WHERE datname = $1) AS exists",
    [testDatabaseName]
  );

  if (!existingDatabase.rows[0]?.exists) {
    await adminClient.query(`CREATE DATABASE "${testDatabaseName}"`);
  }
} finally {
  await adminClient.end();
}
