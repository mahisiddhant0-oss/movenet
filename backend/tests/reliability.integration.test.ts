import request from "supertest";
import { describe, expect, it } from "vitest";

import { createApp } from "../src/app.js";

const app = createApp();

describe("MoveNet API reliability boundaries", () => {
  it("adds a request identifier without exposing implementation details", async () => {
    const response = await request(app).get("/api/v1/health").expect(200);
    expect(response.headers["x-request-id"]).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
    );
  });

  it("returns a safe validation response for malformed JSON", async () => {
    const response = await request(app)
      .post("/api/v1/auth/login")
      .set("Content-Type", "application/json")
      .send('{"email":')
      .expect(400);

    expect(response.body).toEqual({
      success: false,
      error: { code: "MALFORMED_JSON", message: "Request body must contain valid JSON." }
    });
  });

  it("rejects an oversized JSON payload with a client-safe response", async () => {
    const response = await request(app)
      .post("/api/v1/auth/login")
      .send({ email: "a".repeat(1_050_000) })
      .expect(413);

    expect(response.body.error.code).toBe("PAYLOAD_TOO_LARGE");
  });
});
