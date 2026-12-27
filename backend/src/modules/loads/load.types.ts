import type { CargoCategory, Load, LoadStatus } from "../../generated/prisma/client.js";

export type Coordinates = { latitude: number; longitude: number };

export type CreateLoadInput = {
  title: string;
  cargoDescription: string;
  cargoCategory: CargoCategory;
  quotedBudgetPaise?: number | undefined;
  requiredCapacityKg: number;
  pickupLabel: string;
  pickupCity: string;
  pickupState: string;
  pickupAddressLine: string;
  pickupPincode: string;
  pickupCoordinates?: Coordinates | undefined;
  deliveryLabel: string;
  deliveryCity: string;
  deliveryState: string;
  deliveryAddressLine: string;
  deliveryPincode: string;
  deliveryCoordinates?: Coordinates | undefined;
  pickupWindowStart: Date;
  pickupWindowEnd: Date;
  deliveryWindowStart: Date;
  deliveryWindowEnd: Date;
};

export type UpdateLoadInput = {
  title?: string | undefined;
  cargoDescription?: string | undefined;
  cargoCategory?: CargoCategory | undefined;
  quotedBudgetPaise?: number | null | undefined;
  requiredCapacityKg?: number | undefined;
  pickupLabel?: string | undefined;
  pickupCity?: string | undefined;
  pickupState?: string | undefined;
  pickupAddressLine?: string | undefined;
  pickupPincode?: string | undefined;
  pickupCoordinates?: Coordinates | undefined;
  deliveryLabel?: string | undefined;
  deliveryCity?: string | undefined;
  deliveryState?: string | undefined;
  deliveryAddressLine?: string | undefined;
  deliveryPincode?: string | undefined;
  deliveryCoordinates?: Coordinates | undefined;
  pickupWindowStart?: Date | undefined;
  pickupWindowEnd?: Date | undefined;
  deliveryWindowStart?: Date | undefined;
  deliveryWindowEnd?: Date | undefined;
  status?: LoadStatus | undefined;
};
export type ListLoadInput = { page: number; pageSize: number; status?: LoadStatus | undefined };

export type LoadSummary = Pick<
  Load,
  | "id"
  | "title"
  | "cargoDescription"
  | "cargoCategory"
  | "quotedBudgetPaise"
  | "requiredCapacityKg"
  | "pickupLabel"
  | "pickupCity"
  | "pickupState"
  | "pickupAddressLine"
  | "pickupPincode"
  | "deliveryLabel"
  | "deliveryCity"
  | "deliveryState"
  | "deliveryAddressLine"
  | "deliveryPincode"
  | "pickupWindowStart"
  | "pickupWindowEnd"
  | "deliveryWindowStart"
  | "deliveryWindowEnd"
  | "status"
  | "createdAt"
  | "updatedAt"
> & {
  pickupCoordinates: Coordinates | null;
  deliveryCoordinates: Coordinates | null;
};

export type LoadList = { loads: LoadSummary[]; pagination: { page: number; pageSize: number; total: number; totalPages: number } };

const decimalToNumber = (value: { toString(): string } | null): number | null =>
  value === null ? null : Number(value.toString());

export const toLoadSummary = (load: Load): LoadSummary => ({
  id: load.id,
  title: load.title,
  cargoDescription: load.cargoDescription,
  cargoCategory: load.cargoCategory,
  quotedBudgetPaise: load.quotedBudgetPaise,
  requiredCapacityKg: load.requiredCapacityKg,
  pickupLabel: load.pickupLabel,
  pickupCity: load.pickupCity,
  pickupState: load.pickupState,
  pickupAddressLine: load.pickupAddressLine,
  pickupPincode: load.pickupPincode,
  pickupCoordinates:
    decimalToNumber(load.pickupLatitude) === null || decimalToNumber(load.pickupLongitude) === null
      ? null
      : { latitude: decimalToNumber(load.pickupLatitude)!, longitude: decimalToNumber(load.pickupLongitude)! },
  deliveryLabel: load.deliveryLabel,
  deliveryCity: load.deliveryCity,
  deliveryState: load.deliveryState,
  deliveryAddressLine: load.deliveryAddressLine,
  deliveryPincode: load.deliveryPincode,
  deliveryCoordinates:
    decimalToNumber(load.deliveryLatitude) === null || decimalToNumber(load.deliveryLongitude) === null
      ? null
      : { latitude: decimalToNumber(load.deliveryLatitude)!, longitude: decimalToNumber(load.deliveryLongitude)! },
  pickupWindowStart: load.pickupWindowStart,
  pickupWindowEnd: load.pickupWindowEnd,
  deliveryWindowStart: load.deliveryWindowStart,
  deliveryWindowEnd: load.deliveryWindowEnd,
  status: load.status,
  createdAt: load.createdAt,
  updatedAt: load.updatedAt
});
