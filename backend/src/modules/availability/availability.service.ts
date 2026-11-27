import { getAgencyProfile } from "../agencies/agency.service.js";
import { driverRepository } from "../drivers/driver.repository.js";
import { truckRepository } from "../trucks/truck.repository.js";
import { isPrismaDatabaseConstraintViolation } from "../../shared/database/prisma-errors.js";
import { AppError } from "../../shared/errors/app-error.js";
import { invalidateCacheScope } from "../../integrations/redis/cache.js";
import { availabilityRepository } from "./availability.repository.js";
import {
  toAvailabilitySummary,
  type AvailabilityList,
  type AvailabilitySummary,
  type CreateAvailabilityInput,
  type ListAvailabilityInput,
  type UpdateAvailabilityInput
} from "./availability.types.js";

const overlapConstraints = new Set([
  "truck_availabilities_no_published_truck_overlap",
  "truck_availabilities_no_published_driver_overlap"
]);

const notFound = (): AppError =>
  new AppError({ code: "TRUCK_AVAILABILITY_NOT_FOUND", message: "Truck availability not found.", statusCode: 404 });
const conflict = (message: string): AppError =>
  new AppError({ code: "TRUCK_AVAILABILITY_CONFLICT", message, statusCode: 409 });

const getAgencyId = async (ownerUserId: string): Promise<string> =>
  (await getAgencyProfile(ownerUserId)).id;

const ensureActiveResources = async (
  agencyId: string,
  truckId: string,
  driverId: string | null | undefined
): Promise<void> => {
  const truck = await truckRepository.findByIdAndAgencyId(truckId, agencyId);
  if (!truck) throw notFound();
  if (truck.status !== "ACTIVE") {
    throw new AppError({ code: "TRUCK_NOT_ACTIVE", message: "Only active trucks can publish availability.", statusCode: 409 });
  }
  if (driverId === undefined || driverId === null) return;

  const driver = await driverRepository.findByIdAndAgencyId(driverId, agencyId);
  if (!driver) {
    throw new AppError({ code: "DRIVER_NOT_FOUND", message: "Driver not found.", statusCode: 404 });
  }
  if (driver.status !== "ACTIVE") {
    throw new AppError({ code: "DRIVER_NOT_ACTIVE", message: "Only active drivers can be assigned to availability.", statusCode: 409 });
  }
};

const mapConflict = (error: unknown): never => {
  if (isPrismaDatabaseConstraintViolation(error, overlapConstraints)) {
    throw conflict("The truck or assigned driver already has an overlapping published availability window.");
  }
  throw error;
};

export const createAvailability = async (
  ownerUserId: string,
  input: CreateAvailabilityInput
): Promise<AvailabilitySummary> => {
  const agencyId = await getAgencyId(ownerUserId);
  await ensureActiveResources(agencyId, input.truckId, input.driverId);
  try {
    const availability = await availabilityRepository.create(agencyId, input);
    await invalidateCacheScope("matches");
    return toAvailabilitySummary(availability);
  } catch (error) {
    return mapConflict(error);
  }
};

export const getAvailability = async (ownerUserId: string, availabilityId: string) => {
  const availability = await availabilityRepository.findByIdAndAgencyId(
    availabilityId,
    await getAgencyId(ownerUserId)
  );
  if (!availability) throw notFound();
  return toAvailabilitySummary(availability);
};

export const listAvailability = async (
  ownerUserId: string,
  input: ListAvailabilityInput
): Promise<AvailabilityList> => {
  const { availabilities, total } = await availabilityRepository.findPageByAgencyId(
    await getAgencyId(ownerUserId),
    input
  );
  return {
    availabilities: availabilities.map(toAvailabilitySummary),
    pagination: { page: input.page, pageSize: input.pageSize, total, totalPages: Math.ceil(total / input.pageSize) }
  };
};

export const updateAvailability = async (
  ownerUserId: string,
  availabilityId: string,
  input: UpdateAvailabilityInput
): Promise<AvailabilitySummary> => {
  const agencyId = await getAgencyId(ownerUserId);
  const existing = await availabilityRepository.findByIdAndAgencyId(availabilityId, agencyId);
  if (!existing) throw notFound();
  if (existing.status !== "PUBLISHED") {
    throw conflict("Only published availability can be changed or cancelled.");
  }

  const availableFrom = input.availableFrom ?? existing.availableFrom;
  const availableUntil = input.availableUntil ?? existing.availableUntil;
  if (availableUntil.getTime() <= availableFrom.getTime()) {
    throw new AppError({ code: "VALIDATION_ERROR", message: "Availability must end after it starts.", statusCode: 400 });
  }
  const changesOperationalAssignment =
    input.driverId !== undefined ||
    input.availableFrom !== undefined ||
    input.availableUntil !== undefined;
  if (changesOperationalAssignment) {
    await ensureActiveResources(
      agencyId,
      existing.truckId,
      input.driverId === undefined ? existing.driverId : input.driverId
    );
  }
  try {
    const updated = await availabilityRepository.update(existing, input);
    await invalidateCacheScope("matches");
    return toAvailabilitySummary(updated);
  } catch (error) {
    return mapConflict(error);
  }
};
