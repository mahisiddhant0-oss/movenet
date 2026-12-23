import type {
  OAuthProvider,
  EmailVerificationCode,
  RefreshSession,
  User,
  UserRole
} from "../../generated/prisma/client.js";
import { randomUUID } from "node:crypto";
import { prisma } from "../../integrations/prisma/client.js";

type CreateUserInput = {
  email: string;
  fullName: string;
  id: string;
  passwordHash: string;
  role: UserRole;
};

type OAuthUserInput = {
  email: string;
  fullName: string;
  provider: OAuthProvider;
  providerAccountId: string;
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

type CreateEmailVerificationCodeInput = {
  codeHash: string;
  expiresAt: Date;
  userId: string;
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

  findUserByOAuthAccount: async (
    provider: OAuthProvider,
    providerAccountId: string
  ): Promise<User | null> => {
    const account = await prisma.oAuthAccount.findUnique({
      where: { provider_providerAccountId: { provider, providerAccountId } },
      include: { user: true }
    });

    return account?.user ?? null;
  },

  findOrCreateOAuthUser: async (input: OAuthUserInput): Promise<User> =>
    prisma.$transaction(async (transaction) => {
      const existingAccount = await transaction.oAuthAccount.findUnique({
        where: {
          provider_providerAccountId: {
            provider: input.provider,
            providerAccountId: input.providerAccountId
          }
        },
        include: { user: true }
      });

      if (existingAccount) return existingAccount.user;

      const existingUser = await transaction.user.findUnique({
        where: { email: input.email }
      });
      const user = existingUser ?? await transaction.user.create({
        data: {
          id: randomUUID(),
          email: input.email,
          emailVerifiedAt: new Date(),
          fullName: input.fullName,
          role: input.role
        }
      });

      if (existingUser && existingUser.emailVerifiedAt === null) {
        await transaction.user.update({
          where: { id: existingUser.id },
          data: { emailVerifiedAt: new Date() }
        });
      }

      await transaction.oAuthAccount.create({
        data: {
          provider: input.provider,
          providerAccountId: input.providerAccountId,
          userId: user.id
        }
      });

      return user;
    }),

  createEmailVerificationCode: async (
    input: CreateEmailVerificationCodeInput
  ): Promise<EmailVerificationCode> =>
    prisma.$transaction(async (transaction) => {
      await transaction.emailVerificationCode.deleteMany({
        where: { userId: input.userId, consumedAt: null }
      });
      return transaction.emailVerificationCode.create({ data: input });
    }),

  findLatestActiveEmailVerificationCode: async (
    userId: string
  ): Promise<EmailVerificationCode | null> =>
    prisma.emailVerificationCode.findFirst({
      where: { userId, consumedAt: null },
      orderBy: { createdAt: "desc" }
    }),

  incrementEmailVerificationAttempts: async (id: string): Promise<void> => {
    await prisma.emailVerificationCode.update({
      where: { id },
      data: { attempts: { increment: 1 } }
    });
  },

  consumeEmailVerificationCodeAndVerifyUser: async (
    codeId: string,
    userId: string,
    now: Date
  ): Promise<void> => {
    await prisma.$transaction(async (transaction) => {
      await transaction.emailVerificationCode.update({
        where: { id: codeId },
        data: { consumedAt: now }
      });
      await transaction.user.update({
        where: { id: userId },
        data: { emailVerifiedAt: now }
      });
    });
  },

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
