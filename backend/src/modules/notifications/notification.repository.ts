import type { Notification, Prisma } from "../../generated/prisma/client.js";
import { prisma } from "../../integrations/prisma/client.js";
import type { CreateNotificationInput, ListNotificationInput } from "./notification.types.js";

const whereFor = (userId: string, input: ListNotificationInput): Prisma.NotificationWhereInput => ({
  userId,
  ...(input.unreadOnly ? { readAt: null } : {})
});

export const notificationRepository = {
  create: (input: CreateNotificationInput): Promise<Notification> =>
    prisma.notification.create({
      data: {
        userId: input.userId,
        type: input.type,
        title: input.title,
        body: input.body,
        ...(input.data === undefined ? {} : { data: input.data })
      }
    }),

  findPage: async (userId: string, input: ListNotificationInput) => {
    const where = whereFor(userId, input);
    const [notifications, total, unreadCount] = await prisma.$transaction([
      prisma.notification.findMany({
        where,
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        skip: (input.page - 1) * input.pageSize,
        take: input.pageSize
      }),
      prisma.notification.count({ where }),
      prisma.notification.count({ where: { userId, readAt: null } })
    ]);
    return { notifications, total, unreadCount };
  },

  markRead: (id: string, userId: string): Promise<Prisma.BatchPayload> =>
    prisma.notification.updateMany({
      where: { id, userId },
      data: { readAt: new Date() }
    }),

  markAllRead: (userId: string): Promise<Prisma.BatchPayload> =>
    prisma.notification.updateMany({
      where: { userId, readAt: null },
      data: { readAt: new Date() }
    })
};
