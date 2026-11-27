import { randomUUID } from "node:crypto";

import request from "supertest";
import { afterAll, beforeEach, describe, expect, it } from "vitest";

import { createApp } from "../src/app.js";
import { prisma } from "../src/integrations/prisma/client.js";
import { clearTestDatabase } from "./database-cleanup.js";

const app = createApp();
const password = "secure-passphrase-for-movenet-tests";
const auth = (accessToken: string) => ({ Authorization: `Bearer ${accessToken}` });

const register = async (role: "shipper" | "agency") => {
  const response = await request(app)
    .post("/api/v1/auth/register")
    .send({
      fullName: "Admin Test User",
      email: `admin-${randomUUID()}@example.com`,
      password,
      role
    })
    .expect(201);
  return { token: response.body.data.accessToken as string, userId: response.body.data.user.id as string };
};

beforeEach(async () => clearTestDatabase());
afterAll(async () => prisma.$disconnect());

describe("MoveNet administration API", () => {
  it("limits oversight to admins and records agency verification in the audit log", async () => {
    const admin = await register("shipper");
    await prisma.user.update({ where: { id: admin.userId }, data: { role: "ADMIN" } });
    const agencyOwner = await register("agency");
    const agency = await request(app)
      .post("/api/v1/agencies")
      .set(auth(agencyOwner.token))
      .send({ businessName: "Audited Logistics", contactPhone: "+91 98765 43210" })
      .expect(201);
    const agencyId = agency.body.data.agency.id as string;

    await request(app).get("/api/v1/admin/overview").set(auth(agencyOwner.token)).expect(403);

    const overview = await request(app).get("/api/v1/admin/overview").set(auth(admin.token)).expect(200);
    expect(overview.body.data).toMatchObject({ users: 2, agencies: 1, pendingAgencies: 1 });

    const verified = await request(app)
      .patch(`/api/v1/admin/agencies/${agencyId}/verification`)
      .set(auth(admin.token))
      .send({ verificationStatus: "verified" })
      .expect(200);
    expect(verified.body.data.agency.verificationStatus).toBe("VERIFIED");

    const audits = await request(app).get("/api/v1/admin/audit-logs?entityType=AGENCY").set(auth(admin.token)).expect(200);
    expect(audits.body.data.auditLogs).toEqual([
      expect.objectContaining({ action: "AGENCY_VERIFICATION_UPDATED", entityId: agencyId })
    ]);

    await request(app)
      .patch(`/api/v1/admin/users/${admin.userId}/status`)
      .set(auth(admin.token))
      .send({ status: "suspended" })
      .expect(403);
  });
});
