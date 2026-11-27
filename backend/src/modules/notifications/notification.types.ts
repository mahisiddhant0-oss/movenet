import type { NotificationType, Prisma } from "../../generated/prisma/client.js";

export type CreateNotificationInput = {
  userId: string;
  type: NotificationType;
  title: string;
  body: string;
  data?: Prisma.InputJsonValue;
};

export type ListNotificationInput = {
  page: number;
  pageSize: number;
  unreadOnly?: boolean | undefined;
};

export type NotificationSummary = {
  id: string;
  type: NotificationType;
  title: string;
  body: string;
  data: Record<string, unknown> | null;
  readAt: Date | null;
  createdAt: Date;
};

export type NotificationList = {
  notifications: NotificationSummary[];
  unreadCount: number;
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
};
