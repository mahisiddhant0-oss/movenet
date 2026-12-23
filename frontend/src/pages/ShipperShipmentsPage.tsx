import {
  CalendarDays,
  CheckCircle2,
  CircleDollarSign,
  Clock3,
  Eye,
  LayoutDashboard,
  MapPin,
  PackageCheck,
  Pencil,
  Search,
  Truck,
  Weight,
  XCircle
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router";

import {
  DashboardShell,
  type DashboardNavigationItem
} from "../components/layout/DashboardShell";
import { Modal } from "../components/ui/Modal";
import {
  formatInr,
  type MarketplaceShipment,
  type ShipmentStatus
} from "../features/load-board/loadBoardData";
import { loadShipmentDraft } from "../features/shipments/shipmentDraftStorage";
import { useAuth } from "../app/providers/AuthProvider";
import { getMyLoads, getReceivedMarketplaceBids, type LoadSummary } from "../features/marketplace/marketplaceApi";
import { getApiErrorMessage } from "../lib/api";

const navigationItems: DashboardNavigationItem[] = [
  { icon: LayoutDashboard, label: "Overview", to: "/dashboard/shipper" }
];

const statusStyle: Record<ShipmentStatus, string> = {
  BIDDING: "bg-blue-50 text-blue-700",
  CANCELLED: "bg-red-50 text-red-700",
  CARRIER_SELECTED: "bg-purple-50 text-purple-700",
  OPEN: "bg-movenet-success-soft text-movenet-success",
  WITHDRAWN: "bg-slate-100 text-slate-600"
};

const statusText: Record<ShipmentStatus, string> = {
  BIDDING: "Receiving bids",
  CANCELLED: "Cancelled",
  CARRIER_SELECTED: "Carrier selected",
  OPEN: "Listed",
  WITHDRAWN: "Withdrawn"
};

const fromDatabaseLoad = (load: LoadSummary, bidCount: number): MarketplaceShipment => {
  const location = (label: string) => { const [city, ...state] = label.split(",").map((part) => part.trim()); return { city: city || label, state: state.join(", ") || "India" }; };
  const date = (value: string) => new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" }).format(new Date(value));
  return { bidCount, declaredValue: 0, delivery: location(load.deliveryLabel), deliveryDate: date(load.deliveryWindowStart), dimensions: null, distanceKm: 0, estimatedDuration: "Route estimate pending", id: load.id, loadType: load.cargoCategory[0] + load.cargoCategory.slice(1).toLowerCase(), material: load.cargoDescription, offeredPrice: (load.quotedBudgetPaise ?? 0) / 100, pickup: location(load.pickupLabel), pickupDate: date(load.pickupWindowStart), postedAgo: "Live", shipperName: "MoveNet shipper", specialRequirements: [], status: load.status === "BOOKED" ? "CARRIER_SELECTED" : load.status === "CANCELLED" ? "WITHDRAWN" : bidCount ? "BIDDING" : "OPEN", weightKg: load.requiredCapacityKg };
};

export const ShipperShipmentsPage = () => {
  const navigate = useNavigate();
  const { accessToken } = useAuth();
  const [shipments, setShipments] = useState<MarketplaceShipment[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const savedDraft = useMemo(() => loadShipmentDraft(), []);
  const hasSavedDraft = Boolean(
    savedDraft &&
      [savedDraft.pickupLocation, savedDraft.dropoffLocation, savedDraft.materialDescription].some(
        (value) => value.trim()
      )
  );
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<ShipmentStatus | "ALL">("ALL");
  const [statusOverrides, setStatusOverrides] = useState<Record<string, ShipmentStatus>>({});
  const [selectedShipment, setSelectedShipment] = useState<MarketplaceShipment | null>(null);
  const [withdrawTarget, setWithdrawTarget] = useState<MarketplaceShipment | null>(null);
  const [cancellationTarget, setCancellationTarget] = useState<MarketplaceShipment | null>(null);
  const [withdrawReason, setWithdrawReason] = useState("");
  const [cancellationReason, setCancellationReason] = useState("");
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!accessToken) return;
    let active = true;
    const refresh = async (): Promise<void> => {
      try {
        const [loadsResult, bidsResult] = await Promise.all([getMyLoads(accessToken), getReceivedMarketplaceBids(accessToken)]);
        const bidCounts = bidsResult.bids.reduce<Record<string, number>>((counts, bid) => { if (bid.status === "PENDING") counts[bid.loadId] = (counts[bid.loadId] ?? 0) + 1; return counts; }, {});
        if (active) { setShipments(loadsResult.loads.map((load) => fromDatabaseLoad(load, bidCounts[load.id] ?? 0))); setLoadError(null); }
      } catch (error) { if (active) setLoadError(getApiErrorMessage(error, "We could not load your live shipments.")); }
    };
    void refresh();
    const timer = window.setInterval(() => { void refresh(); }, 5_000);
    return () => { active = false; window.clearInterval(timer); };
  }, [accessToken]);

  const shipmentStatus = (shipment: MarketplaceShipment): ShipmentStatus =>
    statusOverrides[shipment.id] ?? shipment.status;

  const visibleShipments = shipments.filter((shipment) => {
    const status = shipmentStatus(shipment);
    const haystack = `${shipment.id} ${shipment.pickup.city} ${shipment.delivery.city} ${shipment.material}`.toLowerCase();
    return (
      (!query.trim() || haystack.includes(query.trim().toLowerCase())) &&
      (statusFilter === "ALL" || status === statusFilter)
    );
  });

  const totals = {
    all: shipments.length,
    open: shipments.filter((shipment) => ["OPEN", "BIDDING"].includes(shipmentStatus(shipment))).length,
    bids: shipments.reduce((total, shipment) => total + shipment.bidCount, 0),
    selected: shipments.filter((shipment) => shipmentStatus(shipment) === "CARRIER_SELECTED").length
  };

  const confirmWithdrawal = () => {
    if (!withdrawTarget || !withdrawReason.trim()) return;
    setStatusOverrides((current) => ({ ...current, [withdrawTarget.id]: "WITHDRAWN" }));
    setMessage(`${withdrawTarget.id} was withdrawn in the frontend preview. Its record remains visible.`);
    setWithdrawTarget(null);
    setWithdrawReason("");
  };

  const confirmCancellation = () => {
    if (!cancellationTarget || !cancellationReason.trim()) return;
    setStatusOverrides((current) => ({ ...current, [cancellationTarget.id]: "CANCELLED" }));
    setMessage(`${cancellationTarget.id} was cancelled in the frontend preview. The carrier selection and shipment history are preserved.`);
    setCancellationTarget(null);
    setCancellationReason("");
  };

  return (
    <DashboardShell navigationItems={navigationItems} roleLabel="Shipper workspace" title="My Shipments">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { Icon: PackageCheck, label: "Total shipments", value: totals.all },
          { Icon: Clock3, label: "Active listings", value: totals.open },
          { Icon: CircleDollarSign, label: "Bids received", value: totals.bids },
          { Icon: Truck, label: "Carriers selected", value: totals.selected }
        ].map(({ Icon, label, value }) => (
          <article className="rounded-2xl border border-movenet-border bg-white p-5 shadow-sm" key={label}>
            <div className="flex items-center justify-between gap-4">
              <div><p className="text-xs font-bold text-movenet-muted">{label}</p><p className="mt-2 text-3xl font-extrabold text-movenet-text">{value}</p></div>
              <span className="flex size-11 items-center justify-center rounded-xl bg-movenet-mint text-movenet-emerald"><Icon className="size-5" /></span>
            </div>
          </article>
        ))}
      </div>

      {message ? <div className="mt-5 flex items-center justify-between gap-4 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-900" role="status"><span>{message}</span><button aria-label="Dismiss" onClick={() => setMessage(null)} type="button"><XCircle className="size-4" /></button></div> : null}
      {loadError ? <div className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">{loadError}</div> : null}

      <section className="mt-6 rounded-2xl border border-movenet-border bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-movenet-border p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <label className="relative w-full max-w-md"><span className="sr-only">Search shipments</span><Search className="absolute left-4 top-1/2 size-4 -translate-y-1/2 text-movenet-muted" /><input className="min-h-11 w-full rounded-xl border bg-movenet-surface pl-10 pr-4 text-sm" onChange={(event) => setQuery(event.target.value)} placeholder="Search shipment, route, or material…" value={query} /></label>
          <select aria-label="Filter shipment status" className="min-h-11 rounded-xl border bg-white px-4 text-sm font-bold text-movenet-text" onChange={(event) => setStatusFilter(event.target.value as ShipmentStatus | "ALL")} value={statusFilter}><option value="ALL">All statuses</option><option value="OPEN">Listed</option><option value="BIDDING">Receiving bids</option><option value="CARRIER_SELECTED">Carrier selected</option><option value="WITHDRAWN">Withdrawn</option></select>
        </div>

        {hasSavedDraft ? (
          <article className="border-b border-movenet-border bg-amber-50/60 p-5 sm:p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div><div className="flex items-center gap-2"><span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-extrabold text-amber-800">Draft</span><span className="text-xs font-bold text-movenet-muted">Saved in this browser</span></div><h2 className="mt-3 text-lg font-extrabold text-movenet-text">{savedDraft?.pickupLocation || "Pickup"} → {savedDraft?.dropoffLocation || "Drop-off"}</h2><p className="mt-1 text-sm text-movenet-muted">{savedDraft?.materialDescription || "Shipment details are still incomplete."}</p></div>
              <button className="flex min-h-10 items-center justify-center gap-2 rounded-lg border border-amber-200 bg-white px-3 text-xs font-extrabold text-amber-900 hover:bg-amber-100" onClick={() => navigate("/dashboard/shipper/create-shipment")} type="button"><Pencil className="size-4" />Continue editing</button>
            </div>
          </article>
        ) : null}
        {visibleShipments.length ? (
          <div className="divide-y divide-movenet-border">
            {visibleShipments.map((shipment) => {
              const status = shipmentStatus(shipment);
              return (
                <article className="p-5 sm:p-6" key={shipment.id}>
                  <div className="flex flex-col gap-5 xl:flex-row xl:items-center">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2"><span className={`rounded-full px-3 py-1 text-xs font-extrabold ${statusStyle[status]}`}>{statusText[status]}</span><span className="text-xs font-bold text-movenet-muted">{shipment.id}</span></div>
                      <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2"><h2 className="text-lg font-extrabold text-movenet-text">{shipment.pickup.city}</h2><span className="text-movenet-emerald">→</span><h2 className="text-lg font-extrabold text-movenet-text">{shipment.delivery.city}</h2></div>
                      <p className="mt-2 text-sm text-movenet-muted">{shipment.material}</p>
                    </div>
                    <div className="grid grid-cols-2 gap-4 text-sm sm:grid-cols-4 xl:min-w-[520px]">
                      <div><p className="text-xs text-movenet-muted">Weight</p><p className="mt-1 font-extrabold text-movenet-text">{shipment.weightKg.toLocaleString("en-IN")} kg</p></div>
                      <div><p className="text-xs text-movenet-muted">Pickup</p><p className="mt-1 font-extrabold text-movenet-text">{shipment.pickupDate}</p></div>
                      <div><p className="text-xs text-movenet-muted">Offered price</p><p className="mt-1 font-extrabold text-movenet-text">{formatInr(shipment.offeredPrice)}</p></div>
                      <div><p className="text-xs text-movenet-muted">Bids</p><p className="mt-1 font-extrabold text-movenet-text">{shipment.bidCount}</p></div>
                    </div>
                    <div className="flex flex-wrap gap-2 xl:justify-end">
                      <button className="flex min-h-10 items-center gap-2 rounded-lg border border-movenet-border px-3 text-xs font-extrabold text-movenet-text hover:bg-movenet-cloud" onClick={() => setSelectedShipment(shipment)} type="button"><Eye className="size-4" />Details</button>
                      {shipment.bidCount > 0 && !["WITHDRAWN", "CANCELLED"].includes(status) ? <button className="min-h-10 rounded-lg bg-movenet-forest px-3 text-xs font-extrabold text-white" onClick={() => navigate("/dashboard/shipper/bids")} type="button">View bids</button> : null}
                      {["OPEN", "BIDDING"].includes(status) ? <button className="min-h-10 rounded-lg px-3 text-xs font-extrabold text-red-700 hover:bg-red-50" onClick={() => setWithdrawTarget(shipment)} type="button">Withdraw</button> : null}
                      {status === "CARRIER_SELECTED" ? <button className="min-h-10 rounded-lg px-3 text-xs font-extrabold text-red-700 hover:bg-red-50" onClick={() => setCancellationTarget(shipment)} type="button">Cancel booking</button> : null}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="px-6 py-16 text-center"><PackageCheck className="mx-auto size-9 text-movenet-muted" /><h2 className="mt-4 text-lg font-extrabold text-movenet-text">No shipments found</h2><p className="mt-2 text-sm text-movenet-muted">Change the search or status filter.</p></div>
        )}
      </section>

      <Modal isOpen={Boolean(selectedShipment)} onClose={() => setSelectedShipment(null)} title="Shipment details">
        {selectedShipment ? <div className="space-y-5"><div className="rounded-xl bg-movenet-surface p-4"><p className="text-lg font-extrabold text-movenet-text">{selectedShipment.pickup.city} → {selectedShipment.delivery.city}</p><p className="mt-1 text-xs text-movenet-muted">{selectedShipment.id} · {selectedShipment.material}</p></div><div className="grid gap-3 sm:grid-cols-2"><Detail icon={<Weight className="size-4" />} label="Weight" value={`${selectedShipment.weightKg.toLocaleString("en-IN")} kg`} /><Detail icon={<CalendarDays className="size-4" />} label="Pickup" value={selectedShipment.pickupDate} /><Detail icon={<CircleDollarSign className="size-4" />} label="Price" value={formatInr(selectedShipment.offeredPrice)} /><Detail icon={<MapPin className="size-4" />} label="Distance" value={selectedShipment.distanceKm ? `${selectedShipment.distanceKm} km` : "Estimate pending"} /></div><div><h3 className="font-extrabold text-movenet-text">Shipment progress</h3><div className="mt-4 grid gap-3 sm:grid-cols-3">{["Listed", "Receiving bids", "Carrier selected"].map((step, index) => { const activeCount = shipmentStatus(selectedShipment) === "CARRIER_SELECTED" ? 3 : shipmentStatus(selectedShipment) === "BIDDING" ? 2 : 1; return <div className={`rounded-xl border p-3 ${index < activeCount ? "border-green-200 bg-green-50" : "border-movenet-border bg-white"}`} key={step}><CheckCircle2 className={`size-4 ${index < activeCount ? "text-movenet-success" : "text-slate-300"}`} /><p className="mt-2 text-xs font-bold text-movenet-text">{step}</p></div>; })}</div></div></div> : null}
      </Modal>

      <Modal isOpen={Boolean(withdrawTarget)} onClose={() => setWithdrawTarget(null)} title="Withdraw shipment">
        <p>Withdrawal removes this job from the Load Board but preserves its history.</p>
        <label className="mt-5 block"><span className="mb-2 block font-bold text-movenet-text">Reason</span><textarea className="min-h-24 w-full rounded-xl border p-4 text-sm" onChange={(event) => setWithdrawReason(event.target.value)} placeholder="Why are you withdrawing this listing?" value={withdrawReason} /></label>
        <button className="mt-5 min-h-11 w-full rounded-xl bg-red-700 px-4 text-sm font-extrabold text-white disabled:opacity-50" disabled={!withdrawReason.trim()} onClick={confirmWithdrawal} type="button">Confirm withdrawal</button>
      </Modal>

      <Modal isOpen={Boolean(cancellationTarget)} onClose={() => setCancellationTarget(null)} title="Cancel booking">
        <p>This carrier has already been selected. Cancelling preserves the booking history and is separate from withdrawing an open listing.</p>
        <label className="mt-5 block"><span className="mb-2 block font-bold text-movenet-text">Cancellation reason</span><textarea className="min-h-24 w-full rounded-xl border p-4 text-sm" onChange={(event) => setCancellationReason(event.target.value)} placeholder="Why are you cancelling this booking?" value={cancellationReason} /></label>
        <button className="mt-5 min-h-11 w-full rounded-xl bg-red-700 px-4 text-sm font-extrabold text-white disabled:opacity-50" disabled={!cancellationReason.trim()} onClick={confirmCancellation} type="button">Confirm cancellation</button>
      </Modal>
    </DashboardShell>
  );
};

const Detail = ({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) => (
  <div className="rounded-xl border border-movenet-border p-3"><span className="text-movenet-muted">{icon}</span><p className="mt-2 text-xs text-movenet-muted">{label}</p><p className="mt-1 text-sm font-extrabold text-movenet-text">{value}</p></div>
);
