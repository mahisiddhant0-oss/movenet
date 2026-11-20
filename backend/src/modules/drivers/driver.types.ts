import type { Driver, DriverStatus } from "../../generated/prisma/client.js";

export type CreateDriverInput = {
  fullName: string;
  licenseExpiresAt: Date;
  licenseNumber: string;
  phone: string;
};

export type UpdateDriverInput = {
  fullName?: string | undefined;
  licenseExpiresAt?: Date | undefined;
  licenseNumber?: string | undefined;
  phone?: string | undefined;
  status?: DriverStatus | undefined;
};

export type ListDriversInput = {
  page: number;
  pageSize: number;
  status?: DriverStatus | undefined;
};

export type DriverSummary = Pick<
  Driver,
  | "createdAt"
  | "fullName"
  | "id"
  | "licenseExpiresAt"
  | "licenseNumber"
  | "phone"
  | "status"
  | "updatedAt"
>;

export type DriverList = {
  drivers: DriverSummary[];
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
};

// Mapping a persistence model to an explicit response shape keeps agencyId private.
export const toDriverSummary = (driver: Driver): DriverSummary => ({
  id: driver.id,
  fullName: driver.fullName,
  phone: driver.phone,
  licenseNumber: driver.licenseNumber,
  licenseExpiresAt: driver.licenseExpiresAt,
  status: driver.status,
  createdAt: driver.createdAt,
  updatedAt: driver.updatedAt
});
