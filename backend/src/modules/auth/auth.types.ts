import type { User, UserRole } from "../../generated/prisma/client.js";

export type AuthenticatedUser = Pick<
  User,
  "email" | "fullName" | "id" | "role"
>;

export type LoginInput = {
  email: string;
  password: string;
};

export type RegisterInput = LoginInput & {
  fullName: string;
  role: "agency" | "shipper";
};

export type UserIdentity = Pick<
  User,
  "email" | "fullName" | "id" | "role" | "status"
>;

export const toAuthenticatedUser = (user: UserIdentity): AuthenticatedUser => ({
  id: user.id,
  fullName: user.fullName,
  email: user.email,
  role: user.role
});

export const mapRegistrationRole = (role: RegisterInput["role"]): UserRole =>
  role === "agency" ? "AGENCY" : "SHIPPER";
