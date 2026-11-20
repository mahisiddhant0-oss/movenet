import type {
  Truck,
  TruckBodyType,
  TruckStatus
} from "../../generated/prisma/client.js";

export type CreateTruckInput = {
  bodyType: TruckBodyType;
  capacityKg: number;
  registrationNumber: string;
};

export type UpdateTruckInput = {
  bodyType?: TruckBodyType | undefined;
  capacityKg?: number | undefined;
  registrationNumber?: string | undefined;
  status?: TruckStatus | undefined;
};

export type ListTrucksInput = {
  page: number;
  pageSize: number;
  status?: TruckStatus | undefined;
};

export type TruckSummary = Pick<
  Truck,
  | "bodyType"
  | "capacityKg"
  | "createdAt"
  | "id"
  | "registrationNumber"
  | "status"
  | "updatedAt"
>;

export type TruckList = {
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
  trucks: TruckSummary[];
};

export const toTruckSummary = (truck: Truck): TruckSummary => ({
  id: truck.id,
  registrationNumber: truck.registrationNumber,
  bodyType: truck.bodyType,
  capacityKg: truck.capacityKg,
  status: truck.status,
  createdAt: truck.createdAt,
  updatedAt: truck.updatedAt
});
