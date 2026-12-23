export type AgencyDriver = {
  aadhaarLastFour: string;
  address?: string;
  experienceYears: number;
  id: string;
  licenceExpiry: string;
  licenceNumber: string;
  name: string;
  phone: string;
  status: "ACTIVE" | "INACTIVE";
  truckRegistration: string | null;
  verified: boolean;
};

export type AgencyBidRecord = {
  amount: number;
  bidId: string;
  driverName: string;
  estimatedDelivery: string;
  message: string;
  offeredPrice: number;
  pickupTime: string;
  route: string;
  shipmentId: string;
  status: "SUBMITTED" | "SHORTLISTED" | "ACCEPTED" | "REJECTED" | "WITHDRAWN" | "CLOSED";
  submittedAt: string;
  truckRegistration: string;
};

export const agencyDrivers: AgencyDriver[] = [
  {
    aadhaarLastFour: "4821",
    experienceYears: 9,
    id: "DRV-301",
    licenceExpiry: "18 Aug 2029",
    licenceNumber: "UK07 20170018421",
    name: "Suresh Yadav",
    phone: "+91 98765 11220",
    status: "ACTIVE",
    truckRegistration: "UK07TA4821",
    verified: true
  },
  {
    aadhaarLastFour: "9104",
    experienceYears: 6,
    id: "DRV-302",
    licenceExpiry: "04 Mar 2028",
    licenceNumber: "UK07 20190009104",
    name: "Deepak Rana",
    phone: "+91 98112 44310",
    status: "ACTIVE",
    truckRegistration: "UK07TB9104",
    verified: true
  },
  {
    aadhaarLastFour: "7122",
    experienceYears: 11,
    id: "DRV-303",
    licenceExpiry: "27 Nov 2030",
    licenceNumber: "UK08 20150007122",
    name: "Kamal Singh",
    phone: "+91 97601 22918",
    status: "ACTIVE",
    truckRegistration: "UK08CA7122",
    verified: true
  },
  {
    aadhaarLastFour: "3310",
    experienceYears: 3,
    id: "DRV-304",
    licenceExpiry: "10 Jan 2027",
    licenceNumber: "UK07 20220003310",
    name: "Amit Chauhan",
    phone: "+91 98971 55883",
    status: "INACTIVE",
    truckRegistration: null,
    verified: false
  }
];

export const agencyBidHistory: AgencyBidRecord[] = [
  {
    amount: 30500,
    bidId: "BID-2041",
    driverName: "Suresh Yadav",
    estimatedDelivery: "22 Dec 2026, 7:30 PM",
    message: "Covered truck and loading coordination are available.",
    offeredPrice: 32000,
    pickupTime: "22 Dec 2026, 10:00 AM",
    route: "Delhi → Jaipur",
    shipmentId: "MN-78456",
    status: "SHORTLISTED",
    submittedAt: "20 Dec 2026, 4:12 PM",
    truckRegistration: "UK07TA4821"
  },
  {
    amount: 27000,
    bidId: "BID-2042",
    driverName: "Deepak Rana",
    estimatedDelivery: "23 Dec 2026, 5:00 PM",
    message: "Capacity confirmed for the cargo.",
    offeredPrice: 28500,
    pickupTime: "23 Dec 2026, 8:00 AM",
    route: "Dehradun → Chandigarh",
    shipmentId: "MN-78457",
    status: "SUBMITTED",
    submittedAt: "20 Dec 2026, 2:34 PM",
    truckRegistration: "UK07TB9104"
  },
  {
    amount: 39800,
    bidId: "BID-2038",
    driverName: "Kamal Singh",
    estimatedDelivery: "24 Dec 2026, 8:00 PM",
    message: "Container truck and experienced driver assigned.",
    offeredPrice: 41000,
    pickupTime: "24 Dec 2026, 9:00 AM",
    route: "Gurugram → Lucknow",
    shipmentId: "MN-78458",
    status: "ACCEPTED",
    submittedAt: "19 Dec 2026, 11:08 AM",
    truckRegistration: "UK08CA7122"
  }
];

export const maskLicence = (licence: string): string => {
  const compact = licence.replace(/\s/g, "");
  return compact.length > 6
    ? `${compact.slice(0, 4)}••••${compact.slice(-4)}`
    : "••••";
};

const agencyBidStorageKey = "movenet.agency.preview-bids.v1";

const canUseStorage = (): boolean => typeof window !== "undefined";

export const loadPreviewAgencyBids = (): AgencyBidRecord[] => {
  if (!canUseStorage()) return [];
  try {
    const stored = window.localStorage.getItem(agencyBidStorageKey);
    return stored ? (JSON.parse(stored) as AgencyBidRecord[]) : [];
  } catch {
    return [];
  }
};

export const savePreviewAgencyBid = (bid: AgencyBidRecord): boolean => {
  if (!canUseStorage()) return false;
  try {
    const current = loadPreviewAgencyBids();
    window.localStorage.setItem(agencyBidStorageKey, JSON.stringify([bid, ...current].slice(0, 30)));
    return true;
  } catch {
    return false;
  }
};

export const updatePreviewAgencyBid = (bid: AgencyBidRecord): boolean => {
  if (!canUseStorage()) return false;
  try {
    const current = loadPreviewAgencyBids();
    window.localStorage.setItem(agencyBidStorageKey, JSON.stringify(current.map((candidate) => candidate.bidId === bid.bidId ? bid : candidate)));
    return true;
  } catch {
    return false;
  }
};
