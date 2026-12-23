export type ShipperProfile = {
  businessAddress: string;
  businessName: string;
  email: string;
  fullName: string;
  phone: string;
};

const profileStorageKey = "movenet.shipper.profile.v1";

const canUseStorage = (): boolean => typeof window !== "undefined";

export const loadShipperProfile = (): ShipperProfile | null => {
  if (!canUseStorage()) return null;

  try {
    const stored = window.localStorage.getItem(profileStorageKey);
    return stored ? (JSON.parse(stored) as ShipperProfile) : null;
  } catch {
    return null;
  }
};

export const saveShipperProfile = (profile: ShipperProfile): boolean => {
  if (!canUseStorage()) return false;

  try {
    window.localStorage.setItem(profileStorageKey, JSON.stringify(profile));
    return true;
  } catch {
    return false;
  }
};
