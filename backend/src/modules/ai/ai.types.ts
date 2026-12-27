import type { AuthenticatedUser } from "../auth/auth.types.js";

export type AiUserRole = "AGENCY" | "SHIPPER";

export type AiUserContext = Readonly<{
  userId: string;
  role: AiUserRole;
}>;

export const toAiUserContext = (
  authenticatedUser: AuthenticatedUser
): AiUserContext => {
  if (
    authenticatedUser.role !== "AGENCY" &&
    authenticatedUser.role !== "SHIPPER"
  ) {
    throw new Error("This user role is not supported by the AI assistant");
  }

  return {
    userId: authenticatedUser.id,
    role: authenticatedUser.role
  };
};