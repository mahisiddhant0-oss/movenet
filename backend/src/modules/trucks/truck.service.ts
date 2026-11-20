import { getAgencyProfile } from "../agencies/agency.service.js";
import {
  hasPrismaErrorCode,
  isPrismaUniqueConstraintViolation
} from "../../shared/database/prisma-errors.js";
import { AppError } from "../../shared/errors/app-error.js";
import { truckRepository } from "./truck.repository.js";
import {
  toTruckSummary,
  type CreateTruckInput,
  type ListTrucksInput,
  type TruckList,
  type TruckSummary,
  type UpdateTruckInput
} from "./truck.types.js";

const truckRegistrationConstraintNames = new Set([
  "registration_number",
  "trucks_registration_number_key",
  "Truck_registrationNumber_key"
]);

const createTruckNotFoundError = (): AppError =>
  new AppError({
    code: "TRUCK_NOT_FOUND",
    message: "Truck not found.",
    statusCode: 404
  });

const getAgencyIdForOwner = async (ownerUserId: string): Promise<string> =>
  (await getAgencyProfile(ownerUserId)).id;

const throwTruckRegistrationConflict = (): never => {
  throw new AppError({
    code: "TRUCK_REGISTRATION_ALREADY_EXISTS",
    message: "A truck with this registration number already exists.",
    statusCode: 409
  });
};

export const createTruck = async (
  ownerUserId: string,
  input: CreateTruckInput
): Promise<TruckSummary> => {
  const agencyId = await getAgencyIdForOwner(ownerUserId);

  try {
    return toTruckSummary(await truckRepository.create(agencyId, input));
  } catch (error) {
    if (isPrismaUniqueConstraintViolation(error, truckRegistrationConstraintNames)) {
      return throwTruckRegistrationConflict();
    }

    throw error;
  }
};

export const getTruck = async (
  ownerUserId: string,
  truckId: string
): Promise<TruckSummary> => {
  const agencyId = await getAgencyIdForOwner(ownerUserId);
  const truck = await truckRepository.findByIdAndAgencyId(truckId, agencyId);

  if (!truck) {
    throw createTruckNotFoundError();
  }

  return toTruckSummary(truck);
};

export const listTrucks = async (
  ownerUserId: string,
  input: ListTrucksInput
): Promise<TruckList> => {
  const agencyId = await getAgencyIdForOwner(ownerUserId);
  const { total, trucks } = await truckRepository.findPageByAgencyId(agencyId, input);

  return {
    trucks: trucks.map(toTruckSummary),
    pagination: {
      page: input.page,
      pageSize: input.pageSize,
      total,
      totalPages: Math.ceil(total / input.pageSize)
    }
  };
};

export const updateTruck = async (
  ownerUserId: string,
  truckId: string,
  input: UpdateTruckInput
): Promise<TruckSummary> => {
  const agencyId = await getAgencyIdForOwner(ownerUserId);

  try {
    const truck = await truckRepository.updateByIdAndAgencyId(truckId, agencyId, input);

    if (!truck) {
      throw createTruckNotFoundError();
    }

    return toTruckSummary(truck);
  } catch (error) {
    if (isPrismaUniqueConstraintViolation(error, truckRegistrationConstraintNames)) {
      return throwTruckRegistrationConflict();
    }

    if (hasPrismaErrorCode(error, "P2025")) {
      throw createTruckNotFoundError();
    }

    throw error;
  }
};
