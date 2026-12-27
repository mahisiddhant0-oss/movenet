import type { MarketplaceShipment } from "../load-board/loadBoardData";

export type ShipmentDraft = {
  additionalStops: string[];
  declaredValue: string;
  deliveryDate: string;
  dimensionUnit: "cm" | "m";
  dropoffContactName: string;
  dropoffContactPhone: string;
  dropoffLocation: string;
  dropoffPincode: string;
  dropoffCity: string;
  dropoffState: string;
  dropoffAddressLine: string;
  dropoffLatitude: string;
  dropoffLongitude: string;
  height: string;
  length: string;
  loadType: string;
  loadingAssistance: boolean;
  materialDescription: string;
  offeredPrice: string;
  officialEmail: string;
  officialPhone: string;
  pickupContactName: string;
  pickupContactPhone: string;
  pickupDate: string;
  pickupLocation: string;
  pickupPincode: string;
  pickupCity: string;
  pickupState: string;
  pickupAddressLine: string;
  pickupLatitude: string;
  pickupLongitude: string;
  pickupTime: string;
  specialRequests: string;
  unloadingAssistance: boolean;
  vehicleRequirement: string;
  weight: string;
  weightUnit: "kg" | "tonnes";
  width: string;
};

export const emptyShipmentDraft: ShipmentDraft = {
  additionalStops: [],
  declaredValue: "",
  deliveryDate: "",
  dimensionUnit: "m",
  dropoffContactName: "",
  dropoffContactPhone: "",
  dropoffLocation: "",
  dropoffPincode: "",
  dropoffCity: "",
  dropoffState: "",
  dropoffAddressLine: "",
  dropoffLatitude: "",
  dropoffLongitude: "",
  height: "",
  length: "",
  loadType: "Full Truck Load",
  loadingAssistance: false,
  materialDescription: "",
  offeredPrice: "",
  officialEmail: "",
  officialPhone: "",
  pickupContactName: "",
  pickupContactPhone: "",
  pickupDate: "",
  pickupLocation: "",
  pickupPincode: "",
  pickupCity: "",
  pickupState: "",
  pickupAddressLine: "",
  pickupLatitude: "",
  pickupLongitude: "",
  pickupTime: "",
  specialRequests: "",
  unloadingAssistance: false,
  vehicleRequirement: "",
  weight: "",
  weightUnit: "kg",
  width: ""
};

const draftStorageKey = "movenet.shipper.shipment-draft.v1";
const publishedStorageKey = "movenet.shipper.published-shipments.v1";

const canUseStorage = (): boolean => typeof window !== "undefined";

export const loadShipmentDraft = (): ShipmentDraft | null => {
  if (!canUseStorage()) return null;
  try {
    const stored = window.localStorage.getItem(draftStorageKey);
    return stored ? ({ ...emptyShipmentDraft, ...JSON.parse(stored) } as ShipmentDraft) : null;
  } catch {
    return null;
  }
};

export const saveShipmentDraft = (draft: ShipmentDraft): boolean => {
  if (!canUseStorage()) return false;
  try {
    window.localStorage.setItem(draftStorageKey, JSON.stringify(draft));
    return true;
  } catch {
    return false;
  }
};

export const clearShipmentDraft = (): void => {
  if (!canUseStorage()) return;
  window.localStorage.removeItem(draftStorageKey);
};

export const loadPublishedShipments = (): MarketplaceShipment[] => {
  if (!canUseStorage()) return [];
  try {
    const stored = window.localStorage.getItem(publishedStorageKey);
    return stored ? (JSON.parse(stored) as MarketplaceShipment[]) : [];
  } catch {
    return [];
  }
};

export const savePublishedShipment = (shipment: MarketplaceShipment): boolean => {
  if (!canUseStorage()) return false;
  try {
    const existing = loadPublishedShipments();
    window.localStorage.setItem(
      publishedStorageKey,
      JSON.stringify([shipment, ...existing].slice(0, 20))
    );
    return true;
  } catch {
    return false;
  }
};

const locationParts = (value: string): { city: string; state: string } => {
  const [city, ...stateParts] = value.split(",").map((part) => part.trim());
  return {
    city: city || value.trim(),
    state: stateParts.join(", ") || "India"
  };
};

const formatDate = (value: string): string => {
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric"
      }).format(date);
};

export const draftToMarketplaceShipment = (
  draft: ShipmentDraft,
  shipperName: string
): MarketplaceShipment => {
  const dimensions = [draft.length, draft.width, draft.height].every(Boolean)
    ? `${draft.length} × ${draft.width} × ${draft.height} ${draft.dimensionUnit}`
    : null;
  const specialRequirements = [
    draft.vehicleRequirement,
    draft.loadingAssistance ? "Loading assistance" : "",
    draft.unloadingAssistance ? "Unloading assistance" : "",
    draft.specialRequests
  ].filter(Boolean);
  const weightKg =
    Number(draft.weight) * (draft.weightUnit === "tonnes" ? 1000 : 1);

  return {
    additionalStops: draft.additionalStops.filter(Boolean),
    bidCount: 0,
    declaredValue: Number(draft.declaredValue),
    delivery: locationParts(draft.dropoffLocation),
    deliveryDate: draft.deliveryDate ? formatDate(draft.deliveryDate) : null,
    dimensions,
    distanceKm: 0,
    estimatedDuration: "Route estimate pending",
    id: `MN-${Date.now().toString().slice(-6)}`,
    loadType: draft.loadType,
    material: draft.materialDescription,
    offeredPrice: Number(draft.offeredPrice),
    pickup: locationParts(draft.pickupLocation),
    pickupDate: formatDate(draft.pickupDate),
    postedAgo: "Just now",
    shipperName,
    specialRequirements,
    status: "OPEN",
    weightKg
  };
};
