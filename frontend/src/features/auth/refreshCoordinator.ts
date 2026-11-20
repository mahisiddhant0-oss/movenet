import { refreshSession } from "./authApi";
import type { AuthenticationResponse } from "./types";

type BrowserLockManager = {
  request: <T>(
    name: string,
    options: { mode: "exclusive" },
    callback: () => Promise<T>
  ) => Promise<T>;
};

type RefreshLease = {
  expiresAt: number;
  ownerId: string;
};

const refreshLockName = "movenet-auth-refresh";
const refreshLeaseKey = "movenet-auth-refresh-lease";
const refreshLeaseDurationMilliseconds = 10_000;
const refreshLeaseRetryMilliseconds = 75;

const wait = (milliseconds: number): Promise<void> =>
  new Promise((resolve) => {
    window.setTimeout(resolve, milliseconds);
  });

const getBrowserLockManager = (): BrowserLockManager | null => {
  if (typeof navigator === "undefined") {
    return null;
  }

  const lockManager = (navigator as Navigator & { locks?: BrowserLockManager }).locks;

  return lockManager ?? null;
};

const readRefreshLease = (): RefreshLease | null => {
  try {
    const storedValue = window.localStorage.getItem(refreshLeaseKey);

    if (!storedValue) {
      return null;
    }

    const parsedValue: unknown = JSON.parse(storedValue);

    if (
      typeof parsedValue !== "object" ||
      parsedValue === null ||
      !("ownerId" in parsedValue) ||
      !("expiresAt" in parsedValue) ||
      typeof parsedValue.ownerId !== "string" ||
      typeof parsedValue.expiresAt !== "number"
    ) {
      return null;
    }

    return {
      ownerId: parsedValue.ownerId,
      expiresAt: parsedValue.expiresAt
    };
  } catch {
    return null;
  }
};

const writeRefreshLease = (lease: RefreshLease): boolean => {
  try {
    window.localStorage.setItem(refreshLeaseKey, JSON.stringify(lease));
    return true;
  } catch {
    return false;
  }
};

const releaseRefreshLease = (ownerId: string): void => {
  try {
    if (readRefreshLease()?.ownerId === ownerId) {
      window.localStorage.removeItem(refreshLeaseKey);
    }
  } catch {
    // A blocked storage API should not prevent the local session flow from finishing.
  }
};

const refreshWithStorageLease = async (): Promise<AuthenticationResponse> => {
  const ownerId = crypto.randomUUID();

  while (true) {
    const now = Date.now();
    const existingLease = readRefreshLease();

    if (!existingLease || existingLease.expiresAt <= now) {
      const candidateLease = {
        ownerId,
        expiresAt: now + refreshLeaseDurationMilliseconds
      };

      if (writeRefreshLease(candidateLease)) {
        const confirmedLease = readRefreshLease();

        if (confirmedLease?.ownerId === ownerId) {
          try {
            return await refreshSession();
          } finally {
            releaseRefreshLease(ownerId);
          }
        }
      } else {
        return refreshSession();
      }
    }

    await wait(refreshLeaseRetryMilliseconds);
  }
};

/**
 * A refresh token is rotated on every successful request. Browser LockManager
 * serializes refreshes across tabs when available. The local-storage lease is a
 * best-effort fallback for browsers without that API and stores only coordination
 * metadata, never a token or user data.
 */
export const restoreSession = (): Promise<AuthenticationResponse> => {
  const lockManager = getBrowserLockManager();

  if (lockManager) {
    return lockManager.request(
      refreshLockName,
      { mode: "exclusive" },
      refreshSession
    );
  }

  return refreshWithStorageLease();
};
