export type ShipmentStatus = "OPEN" | "BIDDING" | "CARRIER_SELECTED" | "WITHDRAWN" | "CANCELLED";
export type BidStatus = "PENDING" | "SHORTLISTED" | "ACCEPTED" | "REJECTED";

export type MarketplaceShipment = {
  additionalStops?: string[];
  bidCount: number;
  declaredValue: number;
  deliveryDate?: string | null;
  delivery: { city: string; state: string };
  deliveryCoordinates?: { latitude: number; longitude: number } | null;
  dimensions: string | null;
  distanceKm: number;
  estimatedDuration: string;
  id: string;
  loadType: string;
  material: string;
  offeredPrice: number;
  pickup: { city: string; state: string };
  pickupCoordinates?: { latitude: number; longitude: number } | null;
  pickupDate: string;
  postedAgo: string;
  shipperName: string;
  specialRequirements: string[];
  status: ShipmentStatus;
  weightKg: number;
};

export type MarketplaceBid = {
  agencyName: string;
  amount: number;
  bidId: string;
  completedJobs: number;
  driverName: string;
  estimatedDelivery: string;
  experienceYears: number;
  message: string;
  pickupTime: string;
  rating: number;
  registrationNumber: string;
  shipmentId: string;
  status: BidStatus;
  submittedAt: string;
  truckCapacityKg: number;
  truckType: string;
  vehicleAvailability: string;
  verified: boolean;
};

export type FleetTruck = {
  capacityKg: number;
  driverName: string | null;
  id: string;
  model: string;
  registrationNumber: string;
  status: "AVAILABLE" | "ASSIGNED" | "IN_TRANSIT" | "UNAVAILABLE" | "RETIRED";
  type: string;
  year: number;
};

export const marketplaceShipments: MarketplaceShipment[] = [
  {
    bidCount: 3,
    declaredValue: 1800000,
    delivery: { city: "Jaipur", state: "Rajasthan" },
    dimensions: "6.2 × 2.4 × 2.6 m",
    distanceKm: 280,
    estimatedDuration: "6–7 hours",
    id: "MN-78456",
    loadType: "Full Truck Load",
    material: "Industrial machinery",
    offeredPrice: 32000,
    pickup: { city: "Delhi", state: "Delhi" },
    pickupDate: "22 Dec 2026",
    postedAgo: "4 hours ago",
    shipperName: "Northstar Manufacturing",
    specialRequirements: ["Covered vehicle", "Loading assistance"],
    status: "BIDDING",
    weightKg: 1850
  },
  {
    bidCount: 2,
    declaredValue: 940000,
    delivery: { city: "Chandigarh", state: "Chandigarh" },
    dimensions: "4.8 × 2.1 × 2.2 m",
    distanceKm: 168,
    estimatedDuration: "4–5 hours",
    id: "MN-78457",
    loadType: "Part Truck Load",
    material: "Electrical equipment",
    offeredPrice: 28500,
    pickup: { city: "Dehradun", state: "Uttarakhand" },
    pickupDate: "23 Dec 2026",
    postedAgo: "6 hours ago",
    shipperName: "Himalayan Electricals",
    specialRequirements: ["Fragile cargo", "Keep dry"],
    status: "OPEN",
    weightKg: 2400
  },
  {
    bidCount: 5,
    declaredValue: 760000,
    delivery: { city: "Lucknow", state: "Uttar Pradesh" },
    dimensions: null,
    distanceKm: 512,
    estimatedDuration: "9–10 hours",
    id: "MN-78458",
    loadType: "Full Truck Load",
    material: "Consumer goods (general cargo)",
    offeredPrice: 41000,
    pickup: { city: "Gurugram", state: "Haryana" },
    pickupDate: "24 Dec 2026",
    postedAgo: "8 hours ago",
    shipperName: "UrbanCart Distribution",
    specialRequirements: ["No open-body truck"],
    status: "BIDDING",
    weightKg: 3200
  },
  {
    bidCount: 1,
    declaredValue: 420000,
    delivery: { city: "Noida", state: "Uttar Pradesh" },
    dimensions: "3.4 × 1.8 × 1.9 m",
    distanceKm: 246,
    estimatedDuration: "5–6 hours",
    id: "MN-78459",
    loadType: "Part Truck Load",
    material: "Packaged food products",
    offeredPrice: 22000,
    pickup: { city: "Ambala", state: "Haryana" },
    pickupDate: "25 Dec 2026",
    postedAgo: "11 hours ago",
    shipperName: "FreshRoute Foods",
    specialRequirements: ["Food-grade vehicle", "Keep dry"],
    status: "OPEN",
    weightKg: 1200
  }
];

export const marketplaceBids: MarketplaceBid[] = [
  {
    agencyName: "SwiftHaul Logistics",
    amount: 30500,
    bidId: "BID-1041",
    completedJobs: 148,
    driverName: "Rakesh Kumar",
    estimatedDelivery: "22 Dec, 7:30 PM",
    experienceYears: 8,
    message: "Closed-body truck is available with a trained driver. We can coordinate loading assistance before arrival.",
    pickupTime: "22 Dec, 10:00 AM",
    rating: 4.8,
    registrationNumber: "HR55AK2184",
    shipmentId: "MN-78456",
    status: "PENDING",
    submittedAt: "Today, 9:42 AM",
    truckCapacityKg: 5000,
    truckType: "Closed-body truck",
    vehicleAvailability: "Available for your pickup window",
    verified: true
  },
  {
    agencyName: "Aravalli Transport Co.",
    amount: 31800,
    bidId: "BID-1042",
    completedJobs: 92,
    driverName: "Imran Khan",
    estimatedDelivery: "22 Dec, 6:45 PM",
    experienceYears: 6,
    message: "Container truck is ready in Delhi from 8:30 AM. We have handled similar machinery loads regularly.",
    pickupTime: "22 Dec, 9:30 AM",
    rating: 4.6,
    registrationNumber: "RJ14GF9012",
    shipmentId: "MN-78456",
    status: "PENDING",
    submittedAt: "Today, 9:16 AM",
    truckCapacityKg: 3500,
    truckType: "Container truck",
    vehicleAvailability: "Available for your pickup window",
    verified: true
  },
  {
    agencyName: "Capital Cargo Movers",
    amount: 29000,
    bidId: "BID-1043",
    completedJobs: 31,
    driverName: "Vikram Rawat",
    estimatedDelivery: "22 Dec, 8:30 PM",
    experienceYears: 3,
    message: "Open-body vehicle can report by 11 AM. Please confirm whether weather cover is needed.",
    pickupTime: "22 Dec, 11:00 AM",
    rating: 4.2,
    registrationNumber: "DL01LM4417",
    shipmentId: "MN-78456",
    status: "PENDING",
    submittedAt: "Today, 8:51 AM",
    truckCapacityKg: 2500,
    truckType: "Open-body truck",
    vehicleAvailability: "Available from 11:00 AM",
    verified: false
  },
  {
    agencyName: "Doon Valley Carriers",
    amount: 27200,
    bidId: "BID-1051",
    completedJobs: 76,
    driverName: "Manoj Negi",
    estimatedDelivery: "23 Dec, 5:00 PM",
    experienceYears: 7,
    message: "A covered truck with food-grade lining is available and the team can confirm delivery updates by phone.",
    pickupTime: "23 Dec, 8:00 AM",
    rating: 4.7,
    registrationNumber: "UK07CB6120",
    shipmentId: "MN-78457",
    status: "PENDING",
    submittedAt: "Yesterday, 6:28 PM",
    truckCapacityKg: 4000,
    truckType: "Closed-body truck",
    vehicleAvailability: "Available for your pickup window",
    verified: true
  }
];

export const agencyFleet: FleetTruck[] = [
  {
    capacityKg: 5000,
    driverName: "Suresh Yadav",
    id: "TRK-201",
    model: "Tata 407 Gold SFC",
    registrationNumber: "UK07TA4821",
    status: "AVAILABLE",
    type: "Closed-body truck",
    year: 2023
  },
  {
    capacityKg: 2500,
    driverName: "Deepak Rana",
    id: "TRK-202",
    model: "Ashok Leyland Bada Dost",
    registrationNumber: "UK07TB9104",
    status: "AVAILABLE",
    type: "Open-body truck",
    year: 2024
  },
  {
    capacityKg: 9000,
    driverName: "Kamal Singh",
    id: "TRK-203",
    model: "BharatBenz 1217C",
    registrationNumber: "UK08CA7122",
    status: "ASSIGNED",
    type: "Container truck",
    year: 2022
  },
  {
    capacityKg: 1800,
    driverName: null,
    id: "TRK-204",
    model: "Mahindra Bolero Pik-Up",
    registrationNumber: "UK07TC3310",
    status: "AVAILABLE",
    type: "Pickup truck",
    year: 2021
  }
];

export const formatInr = (amount: number): string =>
  new Intl.NumberFormat("en-IN", {
    currency: "INR",
    maximumFractionDigits: 0,
    style: "currency"
  }).format(amount);

