import type {
  RefreshSession,
  User,
  UserRole
} from "../../generated/prisma/client.js";
import { prisma } from "../../integrations/prisma/client.js";

type CreateUserInput = {
  email: string;
  fullName: string;
  id: string;
  passwordHash: string;
  role: UserRole;
};

type CreateRefreshSessionInput = {
  expiresAt: Date;
  familyId: string;
  tokenHash: string;
  userId: string;
};

type RotateRefreshSessionInput = CreateRefreshSessionInput & {
  existingSessionId: string;
  now: Date;
};

export const authRepository = {
  createRefreshSession: async (
    input: CreateRefreshSessionInput
  ): Promise<RefreshSession> => prisma.refreshSession.create({ data: input }),

  createUserWithRefreshSession: async (input: {
    session: CreateRefreshSessionInput;
    user: CreateUserInput;
  }): Promise<User> =>
    prisma.$transaction(async (transaction) => {
      const user = await transaction.user.create({ data: input.user });

      await transaction.refreshSession.create({ data: input.session });

      return user;
    }),

  findRefreshSessionByTokenHash: async (
    tokenHash: string
  ): Promise<(RefreshSession & { user: User }) | null> =>
    prisma.refreshSession.findUnique({
      where: { tokenHash },
      include: { user: true }
    }),

  findUserByEmail: async (email: string): Promise<User | null> =>
    prisma.user.findUnique({ where: { email } }),

  findUserById: async (id: string): Promise<User | null> =>
    prisma.user.findUnique({ where: { id } }),

  revokeRefreshSessionByTokenHash: async (
    tokenHash: string,
    now: Date
  ): Promise<void> => {
    await prisma.refreshSession.updateMany({
      where: {
        tokenHash,
        revokedAt: null
      },
      data: { revokedAt: now }
    });
  },

  revokeRefreshSessionFamily: async (
    familyId: string,
    now: Date
  ): Promise<void> => {
    await prisma.refreshSession.updateMany({
      where: {
        familyId,
        revokedAt: null
      },
      data: { revokedAt: now }
    });
  },

  rotateRefreshSession: async (
    input: RotateRefreshSessionInput
  ): Promise<RefreshSession | null> =>
    prisma.$transaction(async (transaction) => {
      const revokedSession = await transaction.refreshSession.updateMany({
        where: {
          id: input.existingSessionId,
          revokedAt: null,
          expiresAt: { gt: input.now }
        },
        data: { revokedAt: input.now }
      });

      if (revokedSession.count !== 1) {
        return null;
      }

      return transaction.refreshSession.create({
        data: {
          userId: input.userId,
          familyId: input.familyId,
          tokenHash: input.tokenHash,
          expiresAt: input.expiresAt
        }
      });
    })
};
