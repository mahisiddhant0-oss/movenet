import {
  BadgeCheck,
  Bookmark,
  Box,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  CircleAlert,
  Filter,
  Gauge,
  LayoutDashboard,
  MessageCircle,
  PackageSearch,
  Search,
  ShieldCheck,
  Star,
  Truck,
  Weight,
  XCircle
} from "lucide-react";
import { type FormEvent, useEffect, useMemo, useState } from "react";

import {
  DashboardShell,
  type DashboardNavigationItem
} from "../components/layout/DashboardShell";
import { Modal } from "../components/ui/Modal";
import {
  agencyFleet,
  formatInr,
  type BidStatus,
  type FleetTruck,
  type MarketplaceBid,
  type MarketplaceShipment
} from "../features/load-board/loadBoardData";
import {
  createMarketplaceBid,
  geocodeLocation,
  getMyMarketplaceBids,
  getMarketplaceLoads,
  getMyLoads,
  getReceivedMarketplaceBids,
  rejectMarketplaceBid,
  type MarketplaceBidSummary,
  type LoadSummary
} from "../features/marketplace/marketplaceApi";
import { useAuth } from "../app/providers/AuthProvider";
import { getApiErrorMessage } from "../lib/api";

type LoadBoardRole = "shipper" | "agency";
type LoadBoardPageProps = { role: LoadBoardRole };

const locationFromLabel = (label: string): { city: string; state: string } => {
  const [city, ...state] = label.split(",").map((part) => part.trim());
  return { city: city || label, state: state.join(", ") || "India" };
};

const formatLoadDate = (value: string): string => new Intl.DateTimeFormat("en-IN", {
  day: "numeric", month: "short", year: "numeric"
}).format(new Date(value));

const postedAgo = (value: string): string => {
  const minutes = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 60_000));
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes} minutes ago`;
  const hours = Math.floor(minutes / 60);
  return hours < 24 ? `${hours} hours ago` : `${Math.floor(hours / 24)} days ago`;
};

const marketplaceShipmentFromLoad = (load: LoadSummary): MarketplaceShipment => ({
  bidCount: 0,
  declaredValue: 0,
  delivery: locationFromLabel(load.deliveryLabel),
  deliveryCoordinates: load.deliveryCoordinates,
  deliveryDate: formatLoadDate(load.deliveryWindowStart),
  dimensions: null,
  distanceKm: 0,
  estimatedDuration: "Route estimate pending",
  id: load.id,
  loadType: load.cargoCategory[0] + load.cargoCategory.slice(1).toLowerCase(),
  material: load.cargoDescription,
  offeredPrice: (load.quotedBudgetPaise ?? 0) / 100,
  pickup: locationFromLabel(load.pickupLabel),
  pickupCoordinates: load.pickupCoordinates,
  pickupDate: formatLoadDate(load.pickupWindowStart),
  postedAgo: postedAgo(load.createdAt),
  shipperName: "MoveNet shipper",
  specialRequirements: [],
  status: load.status === "BOOKED" ? "CARRIER_SELECTED" : load.status === "CANCELLED" ? "WITHDRAWN" : "OPEN",
  weightKg: load.requiredCapacityKg
});

const marketplaceBidFromApi = (bid: MarketplaceBidSummary): MarketplaceBid => ({
  agencyName: bid.agencyName,
  amount: bid.proposedPricePaise / 100,
  bidId: bid.id,
  completedJobs: 0,
  driverName: bid.driverName,
  estimatedDelivery: formatLoadDate(bid.estimatedDeliveryAt),
  experienceYears: 0,
  message: bid.message,
  pickupTime: formatLoadDate(bid.proposedPickupAt),
  rating: 0,
  registrationNumber: bid.truckRegistration,
  shipmentId: bid.loadId,
  status: bid.status === "ACCEPTED" ? "ACCEPTED" : bid.status === "REJECTED" ? "REJECTED" : bid.status === "WITHDRAWN" ? "REJECTED" : "PENDING",
  submittedAt: postedAgo(bid.createdAt),
  truckCapacityKg: 0,
  truckType: bid.truckType,
  vehicleAvailability: "Submitted for this shipment",
  verified: false
});

const statusLabel = (
  shipment: MarketplaceShipment,
  withdrawn: boolean,
  carrierSelected: boolean
) => {
  if (withdrawn) return "Withdrawn";
  if (carrierSelected || shipment.status === "CARRIER_SELECTED") return "Carrier selected";
  return shipment.status === "BIDDING" ? "Bidding active" : "Open for bids";
};

const statusClass = (
  shipment: MarketplaceShipment,
  withdrawn: boolean,
  carrierSelected: boolean
) => {
  if (withdrawn) return "bg-slate-100 text-slate-600";
  if (carrierSelected || shipment.status === "CARRIER_SELECTED") return "bg-blue-50 text-blue-700";
  return shipment.status === "BIDDING"
    ? "bg-blue-50 text-blue-700"
    : "bg-movenet-success-soft text-movenet-success";
};

const shipmentNavigation = (role: LoadBoardRole): DashboardNavigationItem[] => [
  {
    icon: LayoutDashboard,
    label: "Overview",
    to: `/dashboard/${role}`
  }
];

const ShipmentCard = ({
  isSelected,
  carrierSelected,
  onSelect,
  role,
  shipment,
  withdrawn
}: {
  isSelected: boolean;
  carrierSelected: boolean;
  onSelect: () => void;
  role: LoadBoardRole;
  shipment: MarketplaceShipment;
  withdrawn: boolean;
}) => {
  const eligibleTruckCount = agencyFleet.filter(
    (truck) =>
      truck.status === "AVAILABLE" &&
      truck.driverName &&
      truck.capacityKg >= shipment.weightKg
  ).length;

  return (
    <button
      aria-pressed={isSelected}
      className={`w-full rounded-2xl border bg-white p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${
        isSelected
          ? "border-movenet-emerald ring-1 ring-movenet-emerald"
          : "border-movenet-border"
      } ${withdrawn ? "opacity-65" : ""}`}
      onClick={onSelect}
      type="button"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${statusClass(shipment, withdrawn, carrierSelected)}`}>
            <span className="size-1.5 rounded-full bg-current" />
            {statusLabel(shipment, withdrawn, carrierSelected)}
          </span>
          <span className="rounded-full bg-movenet-cloud px-3 py-1 text-xs font-bold text-movenet-muted">
            {shipment.bidCount} {shipment.bidCount === 1 ? "bid" : "bids"}
          </span>
        </div>
        <span className="text-xs font-medium text-movenet-muted">{shipment.postedAgo}</span>
      </div>

      <div className="mt-5 grid grid-cols-[1fr_auto_1fr] items-center gap-3">
        <div>
          <p className="text-lg font-extrabold text-movenet-text">{shipment.pickup.city}</p>
          <p className="mt-0.5 text-xs text-movenet-muted">{shipment.pickup.state}</p>
        </div>
        <div className="flex items-center gap-2 text-movenet-muted">
          <span className="hidden h-px w-8 border-t border-dashed border-slate-400 sm:block" />
          <ChevronRight className="size-5 text-movenet-emerald" />
        </div>
        <div>
          <p className="text-lg font-extrabold text-movenet-text">{shipment.delivery.city}</p>
          <p className="mt-0.5 text-xs text-movenet-muted">{shipment.delivery.state}</p>
        </div>
      </div>

      <div className="mt-5 grid gap-3 border-t border-movenet-border pt-4 sm:grid-cols-3">
        <span className="flex items-center gap-2 text-xs font-semibold text-movenet-text">
          <Box className="size-4 text-movenet-muted" />
          <span className="line-clamp-1">{shipment.material}</span>
        </span>
        <span className="flex items-center gap-2 text-xs font-semibold text-movenet-text">
          <Weight className="size-4 text-movenet-muted" />
          {shipment.weightKg.toLocaleString("en-IN")} kg
        </span>
        <span className="flex items-center gap-2 text-xs font-semibold text-movenet-text">
          <CalendarDays className="size-4 text-movenet-muted" />
          {shipment.pickupDate}
        </span>
      </div>

      <div className="mt-4 flex items-end justify-between gap-4">
        {role === "agency" ? (
          <span className={`text-xs font-bold ${eligibleTruckCount > 0 ? "text-movenet-success" : "text-red-700"}`}>
            {eligibleTruckCount > 0
              ? `${eligibleTruckCount} eligible ${eligibleTruckCount === 1 ? "truck" : "trucks"}`
              : "No eligible truck"}
          </span>
        ) : (
          <span className="text-xs font-semibold text-movenet-muted">Shipment {shipment.id}</span>
        )}
        <div className="text-right">
          <p className="text-xl font-extrabold text-movenet-text">{formatInr(shipment.offeredPrice)}</p>
          <p className="text-xs text-movenet-muted">Offered price</p>
        </div>
      </div>
    </button>
  );
};

const RouteMap = ({ accessToken, shipment }: { accessToken: string | null; shipment: MarketplaceShipment }) => {
  const [coordinates, setCoordinates] = useState<{ pickup: { latitude: number; longitude: number }; delivery: { latitude: number; longitude: number } } | null>(null);
  useEffect(() => {
    if (!accessToken) return;
    let active = true;
    if (shipment.pickupCoordinates && shipment.deliveryCoordinates) {
      setCoordinates({ pickup: shipment.pickupCoordinates, delivery: shipment.deliveryCoordinates });
      return () => { active = false; };
    }
    void Promise.all([
      geocodeLocation(accessToken, `${shipment.pickup.city}, ${shipment.pickup.state}, India`),
      geocodeLocation(accessToken, `${shipment.delivery.city}, ${shipment.delivery.state}, India`)
    ]).then(([pickup, delivery]) => {
      if (active) setCoordinates({ pickup: pickup.location.coordinates, delivery: delivery.location.coordinates });
    }).catch(() => { if (active) setCoordinates(null); });
    return () => { active = false; };
  }, [accessToken, shipment.delivery.city, shipment.delivery.state, shipment.deliveryCoordinates, shipment.pickup.city, shipment.pickup.state, shipment.pickupCoordinates]);

  const mapSource = coordinates ? (() => {
    const padding = 0.18;
    const west = Math.min(coordinates.pickup.longitude, coordinates.delivery.longitude) - padding;
    const east = Math.max(coordinates.pickup.longitude, coordinates.delivery.longitude) + padding;
    const south = Math.min(coordinates.pickup.latitude, coordinates.delivery.latitude) - padding;
    const north = Math.max(coordinates.pickup.latitude, coordinates.delivery.latitude) + padding;
    return `https://www.openstreetmap.org/export/embed.html?bbox=${encodeURIComponent(`${west},${south},${east},${north}`)}&layer=mapnik`;
  })() : null;

  return <div className="relative h-64 overflow-hidden rounded-2xl border border-movenet-border bg-[#eef1e9]">
    {mapSource ? <iframe aria-label={`OpenStreetMap preview from ${shipment.pickup.city} to ${shipment.delivery.city}`} className="absolute inset-0 h-full w-full border-0" loading="lazy" src={mapSource} title="OpenStreetMap route preview" /> : <div className="absolute inset-0 animate-pulse bg-[linear-gradient(35deg,transparent_46%,rgba(120,133,119,.12)_47%,rgba(120,133,119,.12)_48%,transparent_49%)] bg-[length:72px_72px]" />}
    <span className="absolute bottom-5 left-5 rounded-lg border border-movenet-border bg-white px-3 py-2 text-xs font-extrabold text-movenet-text shadow-md">{shipment.pickup.city}</span>
    <span className="absolute right-5 top-5 rounded-lg border border-movenet-border bg-white px-3 py-2 text-xs font-extrabold text-movenet-text shadow-md">{shipment.delivery.city}</span>
    <span className="absolute bottom-4 right-4 rounded-lg bg-movenet-forest px-3 py-2 text-xs font-bold text-white shadow-md">{coordinates ? "Live map preview" : "Loading map…"}</span>
    <a className="absolute bottom-1 left-2 text-[10px] text-slate-600 underline" href="https://www.openstreetmap.org/copyright" rel="noreferrer" target="_blank">© OpenStreetMap contributors</a>
  </div>;
};

const FleetEligibility = ({ shipment }: { shipment: MarketplaceShipment }) => (
  <div className="space-y-2">
    {agencyFleet.map((truck) => {
      const hasCapacity = truck.capacityKg >= shipment.weightKg;
      const isAvailable = truck.status === "AVAILABLE";
      const isEligible = hasCapacity && isAvailable && Boolean(truck.driverName);
      return (
        <div className="flex items-center gap-3 rounded-xl border border-movenet-border p-3" key={truck.id}>
          <span className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${isEligible ? "bg-movenet-success-soft text-movenet-success" : "bg-slate-100 text-slate-500"}`}>
            <Truck className="size-4" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-extrabold text-movenet-text">{truck.registrationNumber} · {truck.type}</p>
            <p className="mt-0.5 text-[11px] text-movenet-muted">{truck.capacityKg.toLocaleString("en-IN")} kg · {truck.driverName ?? "Driver required"}</p>
          </div>
          <span className={`text-[11px] font-extrabold ${isEligible ? "text-movenet-success" : "text-red-700"}`}>
            {isEligible ? "Eligible" : !hasCapacity ? "Low capacity" : !isAvailable ? "Unavailable" : "No driver"}
          </span>
        </div>
      );
    })}
  </div>
);

const BidCard = ({
  bid,
  onStatusChange,
  shipmentWeight
}: {
  bid: MarketplaceBid;
  onStatusChange: (status: BidStatus) => void;
  shipmentWeight: number;
}) => {
  const capacityOk = bid.truckCapacityKg >= shipmentWeight;
  return (
    <article className={`rounded-xl border p-4 ${bid.status === "ACCEPTED" ? "border-green-300 bg-green-50" : "border-movenet-border bg-white"}`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h4 className="text-sm font-extrabold text-movenet-text">{bid.agencyName}</h4>
            {bid.verified ? <BadgeCheck aria-label="Verified agency" className="size-4 text-blue-600" /> : null}
          </div>
          <p className="mt-1 flex items-center gap-1 text-xs text-movenet-muted">
            <Star className="size-3.5 fill-amber-400 text-amber-400" />
            {bid.rating} · {bid.completedJobs} completed jobs · {bid.experienceYears} years
          </p>
        </div>
        <div className="text-right">
          <p className="text-lg font-extrabold text-movenet-text">{formatInr(bid.amount)}</p>
          <p className="text-[11px] font-bold uppercase tracking-wide text-movenet-muted">{bid.status.toLowerCase()}</p>
        </div>
      </div>
      <div className="mt-3 grid gap-2 rounded-lg bg-movenet-surface p-3 text-xs sm:grid-cols-2">
        <p><span className="font-bold text-movenet-text">Truck:</span> {bid.truckType}</p>
        <p><span className="font-bold text-movenet-text">Vehicle:</span> {bid.registrationNumber}</p>
        <p><span className="font-bold text-movenet-text">Capacity:</span> {bid.truckCapacityKg.toLocaleString("en-IN")} kg</p>
        <p><span className="font-bold text-movenet-text">Driver:</span> {bid.driverName}</p>
      </div>
      <p className={`mt-3 flex items-center gap-2 text-xs font-bold ${capacityOk ? "text-movenet-success" : "text-red-700"}`}>
        {capacityOk ? <CheckCircle2 className="size-4" /> : <CircleAlert className="size-4" />}
        {capacityOk ? "Capacity is sufficient for this load" : "Capacity is insufficient"}
      </p>
      {bid.status === "PENDING" || bid.status === "SHORTLISTED" ? (
        <div className="mt-4 flex flex-wrap gap-2">
          <button className="rounded-lg bg-movenet-emerald px-3 py-2 text-xs font-extrabold text-white hover:bg-[#d94a17]" disabled={!capacityOk} onClick={() => onStatusChange("ACCEPTED")} type="button">Accept</button>
          <button className="rounded-lg border border-movenet-border px-3 py-2 text-xs font-bold text-movenet-text hover:bg-movenet-cloud" onClick={() => onStatusChange("SHORTLISTED")} type="button">Shortlist</button>
          <button className="rounded-lg px-3 py-2 text-xs font-bold text-red-700 hover:bg-red-50" onClick={() => onStatusChange("REJECTED")} type="button">Reject</button>
          <button className="ml-auto rounded-lg px-3 py-2 text-xs font-bold text-movenet-muted hover:bg-movenet-cloud" type="button"><MessageCircle className="mr-1 inline size-3.5" />Message</button>
        </div>
      ) : null}
    </article>
  );
};

export const LoadBoardPage = ({ role }: LoadBoardPageProps) => {
  const { accessToken } = useAuth();
  const [allShipments, setAllShipments] = useState<MarketplaceShipment[]>([]);
  const [databaseBids, setDatabaseBids] = useState<MarketplaceBid[]>([]);
  const [isLoadingShipments, setIsLoadingShipments] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [pickupFilter, setPickupFilter] = useState("all");
  const [deliveryFilter, setDeliveryFilter] = useState("all");
  const [loadTypeFilter, setLoadTypeFilter] = useState("all");
  const [pickupDateFilter, setPickupDateFilter] = useState("all");
  const [maxWeightFilter, setMaxWeightFilter] = useState("all");
  const [minPriceFilter, setMinPriceFilter] = useState("all");
  const [selectedShipmentId, setSelectedShipmentId] = useState("");
  const [withdrawnIds, setWithdrawnIds] = useState<Set<string>>(new Set());
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());
  const [submittedBidIds, setSubmittedBidIds] = useState<Set<string>>(new Set());
  const [bidStatuses, setBidStatuses] = useState<Record<string, BidStatus>>(
    {}
  );
  const [isBidModalOpen, setIsBidModalOpen] = useState(false);
  const [isWithdrawModalOpen, setIsWithdrawModalOpen] = useState(false);
  const [selectedTruckId, setSelectedTruckId] = useState("");
  const [bidAmount, setBidAmount] = useState("");
  const [proposedPickupTime, setProposedPickupTime] = useState("");
  const [estimatedDeliveryTime, setEstimatedDeliveryTime] = useState("");
  const [bidMessage, setBidMessage] = useState("");
  const [withdrawReason, setWithdrawReason] = useState("");
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!accessToken) return;
    let active = true;
    setIsLoadingShipments(true);
    setLoadError(null);
    const refresh = async (): Promise<void> => {
      try {
        const [loadsResult, bidsResult] = await Promise.all([
          role === "agency" ? getMarketplaceLoads(accessToken) : getMyLoads(accessToken),
          role === "agency" ? getMyMarketplaceBids(accessToken) : getReceivedMarketplaceBids(accessToken)
        ]);
        if (!active) return;
        setAllShipments(loadsResult.loads.map(marketplaceShipmentFromLoad));
        setDatabaseBids(bidsResult.bids.map(marketplaceBidFromApi));
        setSubmittedBidIds(role === "agency" ? new Set(bidsResult.bids.filter((bid) => bid.status === "PENDING").map((bid) => bid.loadId)) : new Set());
      } catch (error) {
        if (active) setLoadError(getApiErrorMessage(error, "We could not load the live shipment board. Please try again."));
      } finally {
        if (active) setIsLoadingShipments(false);
      }
    };
    void refresh();
    const refreshInterval = window.setInterval(() => { void refresh(); }, 5_000);
    return () => { active = false; window.clearInterval(refreshInterval); };
  }, [accessToken, role]);

  const visibleShipments = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return allShipments.filter((shipment) => {
      const searchable = [shipment.id, shipment.material, shipment.pickup.city, shipment.delivery.city, shipment.loadType, shipment.shipperName].join(" ").toLowerCase();
      return (
        (!query || searchable.includes(query)) &&
        (pickupFilter === "all" || shipment.pickup.city === pickupFilter) &&
        (deliveryFilter === "all" || shipment.delivery.city === deliveryFilter) &&
        (loadTypeFilter === "all" || shipment.loadType === loadTypeFilter) &&
        (pickupDateFilter === "all" || shipment.pickupDate === pickupDateFilter) &&
        (maxWeightFilter === "all" || shipment.weightKg <= Number(maxWeightFilter)) &&
        (minPriceFilter === "all" || shipment.offeredPrice >= Number(minPriceFilter))
      );
    });
  }, [allShipments, deliveryFilter, loadTypeFilter, maxWeightFilter, minPriceFilter, pickupDateFilter, pickupFilter, searchQuery]);

  useEffect(() => {
    if (visibleShipments.length > 0 && !visibleShipments.some((shipment) => shipment.id === selectedShipmentId)) {
      setSelectedShipmentId(visibleShipments[0]?.id ?? "");
    }
  }, [selectedShipmentId, visibleShipments]);

  const selectedShipment = allShipments.find((shipment) => shipment.id === selectedShipmentId) ?? visibleShipments[0] ?? null;
  const carrierSelectedShipmentIds = new Set(
    databaseBids
      .filter((bid) => (bidStatuses[bid.bidId] ?? bid.status) === "ACCEPTED")
      .map((bid) => bid.shipmentId)
  );
  const shipmentBids = selectedShipment
    ? databaseBids
        .filter((bid) => bid.shipmentId === selectedShipment.id && (bidStatuses[bid.bidId] ?? bid.status) !== "REJECTED")
        .map((bid) => ({ ...bid, status: bidStatuses[bid.bidId] ?? bid.status }))
    : [];

  const eligibleTrucks = selectedShipment
    ? agencyFleet.filter((truck) => truck.status === "AVAILABLE" && truck.driverName && truck.capacityKg >= selectedShipment.weightKg)
    : [];

  const openBidModal = () => {
    if (!selectedShipment || eligibleTrucks.length === 0) return;
    setSelectedTruckId(eligibleTrucks[0]?.id ?? "");
    setBidAmount(String(selectedShipment.offeredPrice));
    setProposedPickupTime("");
    setEstimatedDeliveryTime("");
    setBidMessage("");
    setIsBidModalOpen(true);
  };

  const submitBid = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const selectedTruck = eligibleTrucks.find((truck) => truck.id === selectedTruckId);
    if (!selectedShipment || !selectedTruck || !selectedTruck.driverName || Number(bidAmount) <= 0 || !proposedPickupTime || !estimatedDeliveryTime) return;
    if (!accessToken) return;
    try {
      await createMarketplaceBid(accessToken, {
        driverName: selectedTruck.driverName,
        estimatedDeliveryAt: new Date(estimatedDeliveryTime).toISOString(),
        loadId: selectedShipment.id,
        message: bidMessage.trim(),
        proposedPickupAt: new Date(proposedPickupTime).toISOString(),
        proposedPricePaise: Math.round(Number(bidAmount) * 100),
        truckRegistration: selectedTruck.registrationNumber,
        truckType: selectedTruck.type
      });
      setSubmittedBidIds((current) => new Set(current).add(selectedShipment.id));
      setFeedbackMessage(`Bid submitted for ${selectedShipment.id}. The shipper will see it automatically within five seconds.`);
      setIsBidModalOpen(false);
    } catch (error) {
      setFeedbackMessage(getApiErrorMessage(error, "We could not submit this bid. Please try again."));
    }
  };

  const withdrawShipment = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedShipment || !withdrawReason.trim()) return;
    setWithdrawnIds((current) => new Set(current).add(selectedShipment.id));
    setFeedbackMessage(`${selectedShipment.id} is withdrawn in this frontend preview. The record is preserved locally.`);
    setWithdrawReason("");
    setIsWithdrawModalOpen(false);
  };

  const updateBidStatus = async (bid: MarketplaceBid, status: BidStatus) => {
    if (status !== "REJECTED" || !accessToken) {
      setBidStatuses((current) => ({ ...current, [bid.bidId]: status }));
      return;
    }

    // Hide immediately for a responsive UI, then persist the decision so the
    // polling cycle cannot bring the bid back.
    setBidStatuses((current) => ({ ...current, [bid.bidId]: "REJECTED" }));
    setDatabaseBids((current) => current.filter((candidate) => candidate.bidId !== bid.bidId));
    try {
      await rejectMarketplaceBid(accessToken, bid.bidId);
      setFeedbackMessage(`Bid from ${bid.agencyName} rejected. It will not appear again.`);
    } catch (error) {
      setDatabaseBids((current) => [...current, bid]);
      setBidStatuses((current) => {
        const next = { ...current };
        delete next[bid.bidId];
        return next;
      });
      setFeedbackMessage(getApiErrorMessage(error, "We could not reject this bid. Please try again."));
    }
  };

  const clearFilters = () => {
    setSearchQuery("");
    setPickupFilter("all");
    setDeliveryFilter("all");
    setLoadTypeFilter("all");
    setPickupDateFilter("all");
    setMaxWeightFilter("all");
    setMinPriceFilter("all");
  };

  return (
    <DashboardShell
      navigationItems={shipmentNavigation(role)}
      roleLabel={role === "shipper" ? "Shipper workspace" : "Truck agency workspace"}
      title="Load Board"
    >
      <section className="rounded-2xl border border-movenet-border bg-white p-4 shadow-sm sm:p-5">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4 2xl:grid-cols-[minmax(220px,1.4fr)_repeat(6,minmax(125px,1fr))_auto]">
          <label className="relative">
            <span className="sr-only">Search loads</span>
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-movenet-muted" />
            <input className="min-h-12 w-full rounded-xl border bg-movenet-surface pl-10 pr-4 text-sm" onChange={(event) => setSearchQuery(event.target.value)} placeholder="Search route, material, ID…" value={searchQuery} />
          </label>
          <select aria-label="Pickup location" className="min-h-12 rounded-xl border bg-white px-3 text-sm font-semibold text-movenet-text" onChange={(event) => setPickupFilter(event.target.value)} value={pickupFilter}>
            <option value="all">Any pickup</option>
            {[...new Set(allShipments.map((shipment) => shipment.pickup.city))].map((city) => <option key={city}>{city}</option>)}
          </select>
          <select aria-label="Drop-off location" className="min-h-12 rounded-xl border bg-white px-3 text-sm font-semibold text-movenet-text" onChange={(event) => setDeliveryFilter(event.target.value)} value={deliveryFilter}>
            <option value="all">Any drop-off</option>
            {[...new Set(allShipments.map((shipment) => shipment.delivery.city))].map((city) => <option key={city}>{city}</option>)}
          </select>
          <select aria-label="Load type" className="min-h-12 rounded-xl border bg-white px-3 text-sm font-semibold text-movenet-text" onChange={(event) => setLoadTypeFilter(event.target.value)} value={loadTypeFilter}>
            <option value="all">All load types</option>
            {[...new Set(allShipments.map((shipment) => shipment.loadType))].map((type) => <option key={type}>{type}</option>)}
          </select>
          <select aria-label="Pickup date" className="min-h-12 rounded-xl border bg-white px-3 text-sm font-semibold text-movenet-text" onChange={(event) => setPickupDateFilter(event.target.value)} value={pickupDateFilter}>
            <option value="all">Any date</option>
            {[...new Set(allShipments.map((shipment) => shipment.pickupDate))].map((date) => <option key={date}>{date}</option>)}
          </select>
          <select aria-label="Maximum weight" className="min-h-12 rounded-xl border bg-white px-3 text-sm font-semibold text-movenet-text" onChange={(event) => setMaxWeightFilter(event.target.value)} value={maxWeightFilter}>
            <option value="all">Any weight</option>
            <option value="1500">Up to 1,500 kg</option>
            <option value="2500">Up to 2,500 kg</option>
            <option value="5000">Up to 5,000 kg</option>
          </select>
          <select aria-label="Minimum offered price" className="min-h-12 rounded-xl border bg-white px-3 text-sm font-semibold text-movenet-text" onChange={(event) => setMinPriceFilter(event.target.value)} value={minPriceFilter}>
            <option value="all">Any price</option>
            <option value="25000">₹25,000+</option>
            <option value="30000">₹30,000+</option>
            <option value="40000">₹40,000+</option>
          </select>
          <button className="flex min-h-12 items-center justify-center gap-2 rounded-xl px-4 text-sm font-bold text-movenet-muted hover:bg-movenet-cloud hover:text-movenet-text" onClick={clearFilters} type="button">
            <Filter className="size-4" /> Clear
          </button>
        </div>
      </section>

      {feedbackMessage ? (
        <div className="mt-4 flex items-start justify-between gap-4 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-900" role="status">
          <span>{feedbackMessage}</span>
          <button aria-label="Dismiss message" onClick={() => setFeedbackMessage(null)} type="button"><XCircle className="size-4" /></button>
        </div>
      ) : null}

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-lg font-extrabold text-movenet-text">{isLoadingShipments ? "Loading shipments…" : `${visibleShipments.length} shipments found`}</p>
          <p className="mt-1 text-xs text-movenet-muted">
            {role === "agency" ? "Live open jobs published by MoveNet shippers." : "Your live shipment records and received bids."}
          </p>
        </div>
        <span className="rounded-full bg-movenet-mint px-3 py-1.5 text-xs font-bold text-movenet-emerald">Live database</span>
      </div>

      {loadError ? (
        <section className="mt-6 rounded-2xl border border-red-200 bg-red-50 px-6 py-10 text-center">
          <CircleAlert className="mx-auto size-9 text-red-700" />
          <h2 className="mt-4 text-lg font-extrabold text-red-900">Could not load shipments</h2>
          <p className="mt-2 text-sm text-red-800">{loadError}</p>
        </section>
      ) : !isLoadingShipments && visibleShipments.length === 0 ? (
        <section className="mt-6 rounded-2xl border border-dashed border-movenet-border bg-white px-6 py-16 text-center">
          <PackageSearch className="mx-auto size-9 text-movenet-muted" />
          <h2 className="mt-4 text-lg font-extrabold text-movenet-text">No matching shipments</h2>
          <p className="mt-2 text-sm text-movenet-muted">Clear or change the filters to see available jobs.</p>
          <button className="mt-5 rounded-xl bg-movenet-forest px-4 py-2.5 text-sm font-bold text-white" onClick={clearFilters} type="button">Clear all filters</button>
        </section>
      ) : (
        <div className="mt-5 grid gap-6 2xl:grid-cols-[minmax(0,1.05fr)_minmax(430px,0.95fr)]">
          <div className="space-y-4">
            {visibleShipments.map((shipment) => (
              <ShipmentCard
                carrierSelected={carrierSelectedShipmentIds.has(shipment.id)}
                isSelected={shipment.id === selectedShipment?.id}
                key={shipment.id}
                onSelect={() => setSelectedShipmentId(shipment.id)}
                role={role}
                shipment={shipment}
                withdrawn={withdrawnIds.has(shipment.id)}
              />
            ))}
          </div>

          {selectedShipment ? (
            <aside className="space-y-4 2xl:sticky 2xl:top-24 2xl:self-start">
              <RouteMap accessToken={accessToken} shipment={selectedShipment} />
              <section className="rounded-2xl border border-movenet-border bg-white p-5 shadow-sm sm:p-6">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-bold text-movenet-muted">Shipment {selectedShipment.id}</p>
                    <h2 className="mt-1 text-xl font-extrabold text-movenet-text">{selectedShipment.pickup.city} → {selectedShipment.delivery.city}</h2>
                    <p className="mt-1 text-sm text-movenet-muted">{role === "shipper" ? "Your published shipment" : selectedShipment.shipperName}</p>
                  </div>
                  <button aria-label={savedIds.has(selectedShipment.id) ? "Remove saved shipment" : "Save shipment"} className={`flex size-10 items-center justify-center rounded-xl border ${savedIds.has(selectedShipment.id) ? "border-movenet-emerald bg-movenet-mint text-movenet-emerald" : "border-movenet-border text-movenet-muted"}`} onClick={() => setSavedIds((current) => { const next = new Set(current); next.has(selectedShipment.id) ? next.delete(selectedShipment.id) : next.add(selectedShipment.id); return next; })} type="button">
                    <Bookmark className={`size-5 ${savedIds.has(selectedShipment.id) ? "fill-current" : ""}`} />
                  </button>
                </div>

                <dl className="mt-5 grid grid-cols-2 gap-4 border-y border-movenet-border py-5 text-sm sm:grid-cols-4">
                  <div><dt className="text-xs text-movenet-muted">Load</dt><dd className="mt-1 font-extrabold text-movenet-text">{selectedShipment.loadType}</dd></div>
                  <div><dt className="text-xs text-movenet-muted">Weight</dt><dd className="mt-1 font-extrabold text-movenet-text">{selectedShipment.weightKg.toLocaleString("en-IN")} kg</dd></div>
                  <div><dt className="text-xs text-movenet-muted">Pickup</dt><dd className="mt-1 font-extrabold text-movenet-text">{selectedShipment.pickupDate}</dd></div>
                  <div><dt className="text-xs text-movenet-muted">Price</dt><dd className="mt-1 font-extrabold text-movenet-text">{formatInr(selectedShipment.offeredPrice)}</dd></div>
                </dl>

                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  <div className="rounded-xl bg-movenet-surface p-4"><p className="text-xs text-movenet-muted">Material</p><p className="mt-1 text-sm font-bold text-movenet-text">{selectedShipment.material}</p></div>
                  <div className="rounded-xl bg-movenet-surface p-4"><p className="text-xs text-movenet-muted">Dimensions</p><p className="mt-1 text-sm font-bold text-movenet-text">{selectedShipment.dimensions ?? "Not provided"}</p></div>
                  {selectedShipment.deliveryDate ? <div className="rounded-xl bg-movenet-surface p-4"><p className="text-xs text-movenet-muted">Expected delivery</p><p className="mt-1 text-sm font-bold text-movenet-text">{selectedShipment.deliveryDate}</p></div> : null}
                  {selectedShipment.additionalStops?.length ? <div className="rounded-xl bg-movenet-surface p-4"><p className="text-xs text-movenet-muted">Additional stops</p><p className="mt-1 text-sm font-bold text-movenet-text">{selectedShipment.additionalStops.join(" → ")}</p></div> : null}
                </div>

                <div className="mt-5">
                  <p className="text-xs font-bold uppercase tracking-wide text-movenet-muted">Special requirements</p>
                  <div className="mt-2 flex flex-wrap gap-2">{selectedShipment.specialRequirements.map((item) => <span className="rounded-full bg-movenet-cloud px-3 py-1 text-xs font-semibold text-movenet-text" key={item}>{item}</span>)}</div>
                </div>

                {role === "agency" ? (
                  <>
                    <div className="mt-6 flex items-center justify-between gap-3"><h3 className="text-sm font-extrabold text-movenet-text">Your fleet eligibility</h3><span className="text-xs font-bold text-movenet-muted">Required: {selectedShipment.weightKg.toLocaleString("en-IN")} kg</span></div>
                    <div className="mt-3"><FleetEligibility shipment={selectedShipment} /></div>
                    <button className="mt-5 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-movenet-emerald px-4 text-sm font-extrabold text-white hover:bg-[#d94a17] disabled:cursor-not-allowed disabled:bg-slate-300" disabled={eligibleTrucks.length === 0 || submittedBidIds.has(selectedShipment.id) || withdrawnIds.has(selectedShipment.id)} onClick={openBidModal} type="button">
                      <Gauge className="size-4" />
                      {submittedBidIds.has(selectedShipment.id) ? "Bid submitted" : eligibleTrucks.length === 0 ? "No eligible truck" : "Place a bid"}
                    </button>
                  </>
                ) : (
                  <>
                    <div className="mt-6 flex items-center justify-between gap-3"><h3 className="text-sm font-extrabold text-movenet-text">Received bids</h3><span className="text-xs font-bold text-movenet-muted">{shipmentBids.length} available</span></div>
                    <div className="mt-3 space-y-3">
                      {shipmentBids.length > 0 ? shipmentBids.map((bid) => <BidCard bid={bid} key={bid.bidId} onStatusChange={(status) => updateBidStatus(bid, status)} shipmentWeight={selectedShipment.weightKg} />) : <p className="rounded-xl bg-movenet-surface p-4 text-sm text-movenet-muted">No bids have arrived for this shipment yet.</p>}
                    </div>
                    <button className="mt-5 min-h-11 w-full rounded-xl border border-red-200 text-sm font-bold text-red-700 hover:bg-red-50 disabled:opacity-50" disabled={withdrawnIds.has(selectedShipment.id) || shipmentBids.some((bid) => bid.status === "ACCEPTED")} onClick={() => setIsWithdrawModalOpen(true)} type="button">
                      {withdrawnIds.has(selectedShipment.id) ? "Shipment withdrawn" : "Withdraw listing"}
                    </button>
                  </>
                )}
              </section>
            </aside>
          ) : null}
        </div>
      )}

      <Modal isOpen={isBidModalOpen} onClose={() => setIsBidModalOpen(false)} title="Place a bid">
        {selectedShipment ? (
          <form className="space-y-5" id="bid-form" onSubmit={submitBid}>
            <div className="rounded-xl bg-movenet-surface p-4">
              <p className="font-extrabold text-movenet-text">{selectedShipment.pickup.city} → {selectedShipment.delivery.city}</p>
              <p className="mt-1 text-xs text-movenet-muted">Offered price: {formatInr(selectedShipment.offeredPrice)} · Load: {selectedShipment.weightKg.toLocaleString("en-IN")} kg</p>
            </div>
            <div>
              <label className="mb-2 block font-bold text-movenet-text" htmlFor="bidAmount">Your bid price</label>
              <input className="min-h-12 w-full rounded-xl border px-4 text-sm font-bold text-movenet-text" id="bidAmount" min="1" onChange={(event) => setBidAmount(event.target.value)} required type="number" value={bidAmount} />
            </div>
            <div>
              <label className="mb-2 block font-bold text-movenet-text" htmlFor="truck">Select eligible truck</label>
              <select className="min-h-12 w-full rounded-xl border px-4 text-sm text-movenet-text" id="truck" onChange={(event) => setSelectedTruckId(event.target.value)} required value={selectedTruckId}>
                {eligibleTrucks.map((truck: FleetTruck) => <option key={truck.id} value={truck.id}>{truck.registrationNumber} · {truck.type} · {truck.capacityKg.toLocaleString("en-IN")} kg · {truck.driverName}</option>)}
              </select>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div><label className="mb-2 block font-bold text-movenet-text" htmlFor="proposedPickupTime">Proposed pickup time</label><input className="min-h-12 w-full rounded-xl border px-4 text-sm" id="proposedPickupTime" onChange={(event) => setProposedPickupTime(event.target.value)} required type="datetime-local" value={proposedPickupTime} /></div>
              <div><label className="mb-2 block font-bold text-movenet-text" htmlFor="estimatedDeliveryTime">Estimated delivery time</label><input className="min-h-12 w-full rounded-xl border px-4 text-sm" id="estimatedDeliveryTime" min={proposedPickupTime || undefined} onChange={(event) => setEstimatedDeliveryTime(event.target.value)} required type="datetime-local" value={estimatedDeliveryTime} /></div>
            </div>
            <div>
              <label className="mb-2 block font-bold text-movenet-text" htmlFor="bidMessage">Message to shipper <span className="font-normal text-movenet-muted">(optional)</span></label>
              <textarea className="min-h-24 w-full rounded-xl border p-4 text-sm" id="bidMessage" onChange={(event) => setBidMessage(event.target.value)} placeholder="Add pickup availability or relevant information." value={bidMessage} />
            </div>
            {selectedTruckId ? <div className="rounded-xl bg-movenet-surface p-4 text-xs text-movenet-muted"><p className="font-extrabold text-movenet-text">Bid summary</p><p className="mt-2">{formatInr(Number(bidAmount) || 0)} · {eligibleTrucks.find((truck) => truck.id === selectedTruckId)?.registrationNumber} · {eligibleTrucks.find((truck) => truck.id === selectedTruckId)?.driverName ?? "Driver required"}</p></div> : null}
            <div className="flex items-start gap-2 rounded-xl border border-green-200 bg-green-50 p-3 text-xs leading-5 text-green-900"><ShieldCheck className="mt-0.5 size-4 shrink-0" />Capacity and driver eligibility have been checked using frontend mock data.</div>
            <button className="min-h-12 w-full rounded-xl bg-movenet-emerald px-4 text-sm font-extrabold text-white hover:bg-[#d94a17]" type="submit">Submit preview bid</button>
          </form>
        ) : null}
      </Modal>

      <Modal isOpen={isWithdrawModalOpen} onClose={() => setIsWithdrawModalOpen(false)} title="Withdraw shipment listing">
        <form className="space-y-5" onSubmit={withdrawShipment}>
          <p>This removes the shipment from the frontend Load Board but preserves it as a withdrawn record.</p>
          <div>
            <label className="mb-2 block font-bold text-movenet-text" htmlFor="withdrawReason">Withdrawal reason</label>
            <textarea className="min-h-24 w-full rounded-xl border p-4 text-sm" id="withdrawReason" onChange={(event) => setWithdrawReason(event.target.value)} placeholder="Explain why this listing is being withdrawn." required value={withdrawReason} />
          </div>
          <button className="min-h-12 w-full rounded-xl bg-red-700 px-4 text-sm font-extrabold text-white hover:bg-red-800" type="submit">Confirm withdrawal</button>
        </form>
      </Modal>
    </DashboardShell>
  );
};

