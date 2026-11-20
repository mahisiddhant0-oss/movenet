import type { Agency } from "../../generated/prisma/client.js";

export type CreateAgencyProfileInput = {
  businessName: string;
  contactPhone: string;
  description?: string | undefined;
};

export type UpdateAgencyProfileInput = {
  businessName?: string | undefined;
  contactPhone?: string | undefined;
  description?: string | null | undefined;
};

export type AgencyProfile = Pick<
  Agency,
  | "businessName"
  | "contactPhone"
  | "createdAt"
  | "description"
  | "id"
  | "updatedAt"
  | "verificationStatus"
>;

// This explicit mapping prevents persistence-only fields, such as ownerUserId,
// from becoming part of the public API response by accident.
export const toAgencyProfile = (agency: Agency): AgencyProfile => ({
  id: agency.id,
  businessName: agency.businessName,
  contactPhone: agency.contactPhone,
  description: agency.description,
  verificationStatus: agency.verificationStatus,
  createdAt: agency.createdAt,
  updatedAt: agency.updatedAt
});
