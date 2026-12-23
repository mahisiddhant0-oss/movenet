import { CircleDollarSign, Eye, LayoutDashboard, MessageCircle, Pencil, Search, Truck, XCircle } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router";

import { DashboardShell, type DashboardNavigationItem } from "../components/layout/DashboardShell";
import { Modal } from "../components/ui/Modal";
import { formatInr } from "../features/load-board/loadBoardData";
import { type AgencyBidRecord } from "../features/operations/operationsData";
import { useAuth } from "../app/providers/AuthProvider";
import { getMyMarketplaceBids, type MarketplaceBidSummary } from "../features/marketplace/marketplaceApi";
import { getApiErrorMessage } from "../lib/api";

const navigationItems: DashboardNavigationItem[] = [{ icon: LayoutDashboard, label: "Overview", to: "/dashboard/agency" }];
const bidStyle: Record<AgencyBidRecord["status"], string> = { ACCEPTED: "bg-movenet-success-soft text-movenet-success", CLOSED: "bg-slate-100 text-slate-600", REJECTED: "bg-red-50 text-red-700", SHORTLISTED: "bg-purple-50 text-purple-700", SUBMITTED: "bg-blue-50 text-blue-700", WITHDRAWN: "bg-slate-100 text-slate-600" };
const activeBid = (status: AgencyBidRecord["status"]) => status === "SUBMITTED" || status === "SHORTLISTED";

const toAgencyBidRecord = (bid: MarketplaceBidSummary): AgencyBidRecord => ({
  amount: bid.proposedPricePaise / 100,
  bidId: bid.id,
  driverName: bid.driverName,
  estimatedDelivery: new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short" }).format(new Date(bid.estimatedDeliveryAt)),
  message: bid.message,
  offeredPrice: (bid.quotedBudgetPaise ?? 0) / 100,
  pickupTime: new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short" }).format(new Date(bid.proposedPickupAt)),
  route: `${bid.pickupLabel} → ${bid.deliveryLabel}`,
  shipmentId: bid.loadId,
  status: bid.status === "ACCEPTED" ? "ACCEPTED" : bid.status === "REJECTED" ? "REJECTED" : bid.status === "WITHDRAWN" ? "WITHDRAWN" : "SUBMITTED",
  submittedAt: new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short" }).format(new Date(bid.createdAt)),
  truckRegistration: bid.truckRegistration
});

export const AgencyBidsPage = () => {
  const navigate = useNavigate();
  const { accessToken } = useAuth();
  const [bids, setBids] = useState<AgencyBidRecord[]>([]);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<AgencyBidRecord["status"] | "ALL">("ALL");
  const [message, setMessage] = useState<string | null>(null);
  const [detailsTarget, setDetailsTarget] = useState<AgencyBidRecord | null>(null);
  const [editTarget, setEditTarget] = useState<AgencyBidRecord | null>(null);
  const [withdrawTarget, setWithdrawTarget] = useState<AgencyBidRecord | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  useEffect(() => {
    if (!accessToken) return;
    let active = true;
    const refresh = async (): Promise<void> => {
      try {
        const result = await getMyMarketplaceBids(accessToken);
        if (active) { setBids(result.bids.map(toAgencyBidRecord)); setLoadError(null); }
      } catch (error) { if (active) setLoadError(getApiErrorMessage(error, "We could not load your live bids.")); }
    };
    void refresh();
    const timer = window.setInterval(() => { void refresh(); }, 5_000);
    return () => { active = false; window.clearInterval(timer); };
  }, [accessToken]);
  const visibleBids = useMemo(() => bids.filter((bid) => `${bid.bidId} ${bid.shipmentId} ${bid.route} ${bid.truckRegistration}`.toLowerCase().includes(query.trim().toLowerCase()) && (statusFilter === "ALL" || bid.status === statusFilter)), [bids, query, statusFilter]);

  const updateBid = (updated: AgencyBidRecord, successMessage: string) => {
    setBids((current) => current.map((bid) => bid.bidId === updated.bidId ? updated : bid));
    setMessage(`${successMessage} Live edits and withdrawals will be added with bid management.`);
  };
  const saveEdit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editTarget) return;
    const form = new FormData(event.currentTarget);
    const amount = Number(form.get("amount"));
    const pickupTime = String(form.get("pickupTime") ?? "");
    const estimatedDelivery = String(form.get("estimatedDelivery") ?? "");
    const messageText = String(form.get("message") ?? "").trim();
    if (amount <= 0 || !pickupTime || !estimatedDelivery) return;
    updateBid({ ...editTarget, amount, estimatedDelivery, message: messageText, pickupTime }, `${editTarget.bidId} was updated in the frontend preview.`);
    setEditTarget(null);
  };
  const withdrawBid = () => {
    if (!withdrawTarget) return;
    updateBid({ ...withdrawTarget, status: "WITHDRAWN" }, `${withdrawTarget.bidId} was withdrawn. The bid remains in your history.`);
    setWithdrawTarget(null);
  };

  return <DashboardShell navigationItems={navigationItems} roleLabel="Truck agency workspace" title="My Bids">
    <div className="grid gap-4 sm:grid-cols-3"><Metric label="Active bids" value={bids.filter((bid) => activeBid(bid.status)).length} /><Metric label="Accepted" value={bids.filter((bid) => bid.status === "ACCEPTED").length} /><Metric label="Bid value" value={formatInr(bids.filter((bid) => activeBid(bid.status)).reduce((total, bid) => total + bid.amount, 0))} /></div>
    {message ? <div className="mt-5 flex items-center justify-between gap-3 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-900" role="status"><span>{message}</span><button aria-label="Dismiss" onClick={() => setMessage(null)} type="button"><XCircle className="size-4" /></button></div> : null}
    {loadError ? <div className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">{loadError}</div> : null}
    <section className="mt-6 rounded-2xl border border-movenet-border bg-white shadow-sm"><div className="flex flex-col gap-3 border-b border-movenet-border p-4 sm:flex-row sm:p-5"><label className="relative flex-1"><span className="sr-only">Search bids</span><Search className="absolute left-4 top-1/2 size-4 -translate-y-1/2 text-movenet-muted" /><input className="min-h-11 w-full rounded-xl border bg-movenet-surface pl-10 pr-4 text-sm" onChange={(event) => setQuery(event.target.value)} placeholder="Search route, shipment, truck, or bid…" value={query} /></label><select className="min-h-11 rounded-xl border bg-white px-4 text-sm font-bold" onChange={(event) => setStatusFilter(event.target.value as AgencyBidRecord["status"] | "ALL")} value={statusFilter}><option value="ALL">All statuses</option>{(["SUBMITTED", "SHORTLISTED", "ACCEPTED", "REJECTED", "WITHDRAWN"] as const).map((status) => <option key={status} value={status}>{status.toLowerCase()}</option>)}</select></div><div className="divide-y divide-movenet-border">{visibleBids.map((bid) => <article className="grid gap-5 p-5 lg:grid-cols-[1.2fr_0.8fr_auto] lg:items-center" key={bid.bidId}><div><div className="flex flex-wrap items-center gap-2"><span className={`rounded-full px-3 py-1 text-xs font-extrabold ${bidStyle[bid.status]}`}>{bid.status.toLowerCase()}</span><span className="text-xs font-bold text-movenet-muted">{bid.bidId}</span></div><h2 className="mt-3 text-lg font-extrabold text-movenet-text">{bid.route}</h2><p className="mt-1 text-xs text-movenet-muted">Shipment {bid.shipmentId} · Submitted {bid.submittedAt}</p></div><div className="grid grid-cols-2 gap-4"><div><p className="text-xs text-movenet-muted">Your bid</p><p className="mt-1 font-extrabold text-movenet-text">{formatInr(bid.amount)}</p><p className="mt-1 text-xs text-movenet-muted">Shipper offered {formatInr(bid.offeredPrice)}</p></div><div><p className="text-xs text-movenet-muted">Truck and driver</p><p className="mt-1 text-xs font-extrabold text-movenet-text">{bid.truckRegistration}</p><p className="text-xs text-movenet-muted">{bid.driverName}</p></div></div><div className="flex flex-wrap gap-2 lg:justify-end"><button className="flex min-h-10 items-center gap-2 rounded-lg border border-movenet-border px-3 text-xs font-extrabold text-movenet-text" onClick={() => setDetailsTarget(bid)} type="button"><Eye className="size-4" />Details</button><button className="flex min-h-10 items-center gap-2 rounded-lg border border-movenet-border px-3 text-xs font-extrabold text-movenet-text" onClick={() => navigate("/dashboard/agency/messages")} type="button"><MessageCircle className="size-4" />Message</button>{activeBid(bid.status) ? <><button className="flex min-h-10 items-center gap-2 rounded-lg px-3 text-xs font-extrabold text-movenet-emerald hover:bg-movenet-mint" onClick={() => setEditTarget(bid)} type="button"><Pencil className="size-3.5" />Edit</button><button className="min-h-10 rounded-lg px-3 text-xs font-extrabold text-red-700 hover:bg-red-50" onClick={() => setWithdrawTarget(bid)} type="button">Withdraw</button></> : null}</div></article>)}{visibleBids.length === 0 ? <div className="px-6 py-16 text-center"><CircleDollarSign className="mx-auto size-9 text-movenet-muted" /><h2 className="mt-4 text-lg font-extrabold text-movenet-text">No bids found</h2><p className="mt-2 text-sm text-movenet-muted">Change the search or status filter.</p></div> : null}</div></section>
    <Modal isOpen={Boolean(detailsTarget)} onClose={() => setDetailsTarget(null)} title="Bid details">{detailsTarget ? <BidDetails bid={detailsTarget} /> : null}</Modal>
    <Modal isOpen={Boolean(editTarget)} onClose={() => setEditTarget(null)} title="Edit bid">{editTarget ? <form className="space-y-4" onSubmit={saveEdit}><p className="rounded-xl bg-movenet-surface p-3 text-sm font-bold text-movenet-text">{editTarget.route} · {editTarget.truckRegistration}</p><Field label="Proposed bid price"><input className="min-h-11 w-full rounded-xl border px-4 text-sm" defaultValue={editTarget.amount} min="1" name="amount" required type="number" /></Field><Field label="Proposed pickup time"><input className="min-h-11 w-full rounded-xl border px-4 text-sm" defaultValue={editTarget.pickupTime} name="pickupTime" required /></Field><Field label="Estimated delivery time"><input className="min-h-11 w-full rounded-xl border px-4 text-sm" defaultValue={editTarget.estimatedDelivery} name="estimatedDelivery" required /></Field><Field label="Message to shipper"><textarea className="min-h-24 w-full rounded-xl border p-4 text-sm" defaultValue={editTarget.message} name="message" /></Field><button className="min-h-11 w-full rounded-xl bg-movenet-emerald text-sm font-extrabold text-white" type="submit">Save bid changes</button></form> : null}</Modal>
    <Modal isOpen={Boolean(withdrawTarget)} onClose={() => setWithdrawTarget(null)} title="Withdraw bid">{withdrawTarget ? <div><p className="text-sm leading-6 text-movenet-muted">This removes your active bid from consideration but keeps it in bid history.</p><button className="mt-5 min-h-11 w-full rounded-xl bg-red-700 text-sm font-extrabold text-white" onClick={withdrawBid} type="button">Confirm withdrawal</button></div> : null}</Modal>
  </DashboardShell>;
};

const BidDetails = ({ bid }: { bid: AgencyBidRecord }) => <div className="space-y-4"><div className="rounded-xl bg-movenet-surface p-4"><p className="font-extrabold text-movenet-text">{bid.route}</p><p className="mt-1 text-xs text-movenet-muted">Shipment {bid.shipmentId} · {bid.bidId}</p></div><div className="grid gap-3 sm:grid-cols-2"><Info label="Shipper offered" value={formatInr(bid.offeredPrice)} /><Info label="Your bid" value={formatInr(bid.amount)} /><Info label="Truck / driver" value={`${bid.truckRegistration} · ${bid.driverName}`} /><Info label="Status" value={bid.status.toLowerCase()} /><Info label="Proposed pickup" value={bid.pickupTime} /><Info label="Estimated delivery" value={bid.estimatedDelivery} /></div><div><p className="text-xs font-bold uppercase tracking-wide text-movenet-muted">Your message</p><p className="mt-2 rounded-xl bg-movenet-surface p-4 text-sm leading-6 text-movenet-text">{bid.message || "No additional message."}</p></div></div>;
const Field = ({ children, label }: { children: React.ReactNode; label: string }) => <label className="block"><span className="mb-2 block text-sm font-bold text-movenet-text">{label}</span>{children}</label>;
const Info = ({ label, value }: { label: string; value: string }) => <div className="rounded-xl border border-movenet-border p-3"><p className="text-xs text-movenet-muted">{label}</p><p className="mt-1 text-sm font-extrabold text-movenet-text">{value}</p></div>;
const Metric = ({ label, value }: { label: string; value: number | string }) => <article className="rounded-2xl border border-movenet-border bg-white p-5 shadow-sm"><div className="flex items-center gap-4"><span className="flex size-11 items-center justify-center rounded-xl bg-movenet-mint text-movenet-emerald">{label === "Accepted" ? <Truck className="size-5" /> : <CircleDollarSign className="size-5" />}</span><div><p className="text-xs font-bold text-movenet-muted">{label}</p><p className="mt-1 text-2xl font-extrabold text-movenet-text">{value}</p></div></div></article>;
