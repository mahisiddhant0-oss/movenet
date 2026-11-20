import { getAgencyProfile } from "../agencies/agency.service.js";
import {
  hasPrismaErrorCode,
  isPrismaUniqueConstraintViolation
} from "../../shared/database/prisma-errors.js";
import { AppError } from "../../shared/errors/app-error.js";
import { driverRepository } from "./driver.repository.js";
import {
  toDriverSummary,
  type CreateDriverInput,
  type DriverList,
  type DriverSummary,
  type ListDriversInput,
  type UpdateDriverInput
} from "./driver.types.js";

const driverLicenceConstraintNames = new Set([
  "license_number",
  "drivers_license_number_key",
  "Driver_licenseNumber_key"
]);

const createDriverNotFoundError = (): AppError =>
  new AppError({
    code: "DRIVER_NOT_FOUND",
    message: "Driver not found.",
    statusCode: 404
  });

const getAgencyIdForOwner = async (ownerUserId: string): Promise<string> =>
  (await getAgencyProfile(ownerUserId)).id;

const throwDriverLicenceConflict = (): never => {
  throw new AppError({
    code: "DRIVER_LICENSE_ALREADY_EXISTS",
    message: "A driver with this licence number already exists.",
    statusCode: 409
  });
};

export const createDriver = async (
  ownerUserId: string,
  input: CreateDriverInput
): Promise<DriverSummary> => {
  const agencyId = await getAgencyIdForOwner(ownerUserId);

  try {
    return toDriverSummary(await driverRepository.create(agencyId, input));
  } catch (error) {
    if (isPrismaUniqueConstraintViolation(error, driverLicenceConstraintNames)) {
      return throwDriverLicenceConflict();
    }

    throw error;
  }
};

export const getDriver = async (
  ownerUserId: string,
  driverId: string
): Promise<DriverSummary> => {
  const agencyId = await getAgencyIdForOwner(ownerUserId);
  const driver = await driverRepository.findByIdAndAgencyId(driverId, agencyId);

  if (!driver) {
    throw createDriverNotFoundError();
  }

  return toDriverSummary(driver);
};

export const listDrivers = async (
  ownerUserId: string,
  input: ListDriversInput
): Promise<DriverList> => {
  const agencyId = await getAgencyIdForOwner(ownerUserId);
  const { drivers, total } = await driverRepository.findPageByAgencyId(agencyId, input);

  return {
    drivers: drivers.map(toDriverSummary),
    pagination: {
      page: input.page,
      pageSize: input.pageSize,
      total,
      totalPages: Math.ceil(total / input.pageSize)
    }
  };
};

export const updateDriver = async (
  ownerUserId: string,
  driverId: string,
  input: UpdateDriverInput
): Promise<DriverSummary> => {
  const agencyId = await getAgencyIdForOwner(ownerUserId);

  try {
    const driver = await driverRepository.updateByIdAndAgencyId(driverId, agencyId, input);

    if (!driver) {
      throw createDriverNotFoundError();
    }

    return toDriverSummary(driver);
  } catch (error) {
    if (isPrismaUniqueConstraintViolation(error, driverLicenceConstraintNames)) {
      return throwDriverLicenceConflict();
    }

    if (hasPrismaErrorCode(error, "P2025")) {
      throw createDriverNotFoundError();
    }

    throw error;
  }
};
