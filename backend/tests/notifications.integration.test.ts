import { randomUUID } from "node:crypto";

import request from "supertest";
import { afterAll, beforeEach, describe, expect, it } from "vitest";

import { createApp } from "../src/app.js";
import { prisma } from "../src/integrations/prisma/client.js";
import { clearTestDatabase } from "./database-cleanup.js";

const app = createApp();
const password = "secure-passphrase-for-movenet-tests";
const auth = (accessToken: string) => ({ Authorization: `Bearer ${accessToken}` });

const register = async (): Promise<{ token: string; userId: string }> => {
  const response = await request(app)
    .post("/api/v1/auth/register")
    .send({
      fullName: "Notification Test User",
      email: `notification-${randomUUID()}@example.com`,
      password,
      role: "shipper"
    })
    .expect(201);
  return { token: response.body.data.accessToken as string, userId: response.body.data.user.id as string };
};

beforeEach(async () => clearTestDatabase());
afterAll(async () => prisma.$disconnect());

describe("MoveNet notifications API", () => {
  it("lists, filters, and marks only the current user's notifications as read", async () => {
    const first = await register();
    const second = await register();
    const firstNotification = await prisma.notification.create({
      data: {
        userId: first.userId,
        type: "OFFER_RECEIVED",
        title: "New offer",
        body: "An offer is available."
      }
    });
    await prisma.notification.create({
      data: {
        userId: second.userId,
        type: "BOOKING_CONFIRMED",
        title: "Other user notification",
        body: "This must stay private."
      }
    });

    const listed = await request(app)
      .get("/api/v1/notifications?unreadOnly=true")
      .set(auth(first.token))
      .expect(200);
    expect(listed.body.data).toMatchObject({ unreadCount: 1, pagination: { total: 1 } });
    expect(listed.body.data.notifications[0].id).toBe(firstNotification.id);

    await request(app)
      .patch(`/api/v1/notifications/${firstNotification.id}/read`)
      .set(auth(first.token))
      .expect(204);

    await request(app)
      .patch(`/api/v1/notifications/${firstNotification.id}/read`)
      .set(auth(first.token))
      .expect(204);

    await request(app)
      .patch(`/api/v1/notifications/${firstNotification.id}/read`)
      .set(auth(second.token))
      .expect(404);

    const after = await request(app)
      .get("/api/v1/notifications?unreadOnly=true")
      .set(auth(first.token))
      .expect(200);
    expect(after.body.data).toMatchObject({ unreadCount: 0, pagination: { total: 0 } });
  });
});
