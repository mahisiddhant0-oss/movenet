import { AppError } from "../../shared/errors/app-error.js";
import {
  hasPrismaErrorCode,
  isPrismaUniqueConstraintViolation
} from "../../shared/database/prisma-errors.js";
import { agencyRepository } from "./agency.repository.js";
import {
  toAgencyProfile,
  type AgencyProfile,
  type CreateAgencyProfileInput,
  type UpdateAgencyProfileInput
} from "./agency.types.js";

const agencyOwnerConstraintNames = new Set([
  "owner_user_id",
  "agencies_owner_user_id_key",
  "Agency_ownerUserId_key"
]);

const createNotFoundError = (): AppError =>
  new AppError({
    code: "AGENCY_PROFILE_NOT_FOUND",
    message: "Create your agency profile before continuing.",
    statusCode: 404
  });

export const createAgencyProfile = async (
  ownerUserId: string,
  input: CreateAgencyProfileInput
): Promise<AgencyProfile> => {
  try {
    const agency = await agencyRepository.create(ownerUserId, input);

    return toAgencyProfile(agency);
  } catch (error) {
    // The unique database constraint remains the final guard during concurrent requests.
    if (isPrismaUniqueConstraintViolation(error, agencyOwnerConstraintNames)) {
      throw new AppError({
        code: "AGENCY_PROFILE_ALREADY_EXISTS",
        message: "This account already has an agency profile.",
        statusCode: 409
      });
    }

    throw error;
  }
};

export const getAgencyProfile = async (
  ownerUserId: string
): Promise<AgencyProfile> => {
  const agency = await agencyRepository.findByOwnerUserId(ownerUserId);

  if (!agency) {
    throw createNotFoundError();
  }

  return toAgencyProfile(agency);
};

export const updateAgencyProfile = async (
  ownerUserId: string,
  input: UpdateAgencyProfileInput
): Promise<AgencyProfile> => {
  try {
    const agency = await agencyRepository.updateByOwnerUserId(ownerUserId, input);

    return toAgencyProfile(agency);
  } catch (error) {
    if (hasPrismaErrorCode(error, "P2025")) {
      throw createNotFoundError();
    }

    throw error;
  }
};
