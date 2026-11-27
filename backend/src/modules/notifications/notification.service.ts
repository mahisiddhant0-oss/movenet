import type { Notification, Prisma } from "../../generated/prisma/client.js";
import { AppError } from "../../shared/errors/app-error.js";
import { notificationRepository } from "./notification.repository.js";
import type {
  CreateNotificationInput,
  ListNotificationInput,
  NotificationList,
  NotificationSummary
} from "./notification.types.js";

const toData = (value: Prisma.JsonValue | null): Record<string, unknown> | null =>
  value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;

const toSummary = (notification: Notification): NotificationSummary => ({
  id: notification.id,
  type: notification.type,
  title: notification.title,
  body: notification.body,
  data: toData(notification.data),
  readAt: notification.readAt,
  createdAt: notification.createdAt
});

export const createNotification = async (input: CreateNotificationInput): Promise<void> => {
  await notificationRepository.create(input);
};

// Notifications improve product visibility but must not make a completed booking or
// offer write fail after its authoritative PostgreSQL transaction has committed.
export const createNotificationSafely = (input: CreateNotificationInput): void => {
  void createNotification(input).catch((error: unknown) => {
    console.error({
      event: "notification_write_failed",
      type: input.type,
      userId: input.userId,
      error: error instanceof Error ? error.message : "Unknown notification error"
    });
  });
};

export const listNotifications = async (
  userId: string,
  input: ListNotificationInput
): Promise<NotificationList> => {
  const result = await notificationRepository.findPage(userId, input);
  return {
    notifications: result.notifications.map(toSummary),
    unreadCount: result.unreadCount,
    pagination: {
      page: input.page,
      pageSize: input.pageSize,
      total: result.total,
      totalPages: Math.ceil(result.total / input.pageSize)
    }
  };
};

export const markNotificationRead = async (userId: string, notificationId: string): Promise<void> => {
  const updated = await notificationRepository.markRead(notificationId, userId);
  if (updated.count !== 1) {
    throw new AppError({
      code: "NOTIFICATION_NOT_FOUND",
      message: "Notification not found.",
      statusCode: 404
    });
  }
};

export const markAllNotificationsRead = async (userId: string): Promise<number> =>
  (await notificationRepository.markAllRead(userId)).count;
