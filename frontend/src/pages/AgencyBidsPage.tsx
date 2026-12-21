import {
  CircleDollarSign,
  LayoutDashboard,
  MessageCircle,
  Search,
  Truck,
  XCircle
} from "lucide-react";
import { useState } from "react";

import {
  DashboardShell,
  type DashboardNavigationItem
} from "../components/layout/DashboardShell";
import { formatInr } from "../features/load-board/loadBoardData";
import {
  agencyBidHistory,
  type AgencyBidRecord
} from "../features/operations/operationsData";

const navigationItems: DashboardNavigationItem[] = [
  { icon: LayoutDashboard, label: "Overview", to: "/dashboard/agency" }
];

const bidStyle: Record<AgencyBidRecord["status"], string> = {
  ACCEPTED: "bg-movenet-success-soft text-movenet-success",
  REJECTED: "bg-red-50 text-red-700",
  SHORTLISTED: "bg-purple-50 text-purple-700",
  SUBMITTED: "bg-blue-50 text-blue-700",
  WITHDRAWN: "bg-slate-100 text-slate-600"
};

export const AgencyBidsPage = () => {
  const [bids, setBids] = useState(agencyBidHistory);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<AgencyBidRecord["status"] | "ALL">("ALL");
  const [message, setMessage] = useState<string | null>(null);

  const visibleBids = bids.filter((bid) => {
    const haystack = `${bid.bidId} ${bid.shipmentId} ${bid.route} ${bid.truckRegistration}`.toLowerCase();
    return (!query.trim() || haystack.includes(query.trim().toLowerCase())) && (statusFilter === "ALL" || bid.status === statusFilter);
  });

  const withdrawBid = (bidId: string) => {
    setBids((current) =>
      current.map((bid) =>
        bid.bidId === bidId ? { ...bid, status: "WITHDRAWN" } : bid
      )
    );
    setMessage(`${bidId} was withdrawn from the frontend preview.`);
  };

  return (
    <DashboardShell navigationItems={navigationItems} roleLabel="Truck agency workspace" title="My Bids">
      <div className="grid gap-4 sm:grid-cols-3"><Metric label="Active bids" value={bids.filter((bid) => ["SUBMITTED", "SHORTLISTED"].includes(bid.status)).length} /><Metric label="Accepted" value={bids.filter((bid) => bid.status === "ACCEPTED").length} /><Metric label="Bid value" value={formatInr(bids.reduce((total, bid) => total + bid.amount, 0))} /></div>
      {message ? <div className="mt-5 flex items-center justify-between gap-4 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-900" role="status"><span>{message}</span><button aria-label="Dismiss" onClick={() => setMessage(null)} type="button"><XCircle className="size-4" /></button></div> : null}
      <section className="mt-6 rounded-2xl border border-movenet-border bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-movenet-border p-4 sm:flex-row sm:p-5"><label className="relative flex-1"><span className="sr-only">Search bids</span><Search className="absolute left-4 top-1/2 size-4 -translate-y-1/2 text-movenet-muted" /><input className="min-h-11 w-full rounded-xl border bg-movenet-surface pl-10 pr-4 text-sm" onChange={(event) => setQuery(event.target.value)} placeholder="Search route, shipment, truck, or bid…" value={query} /></label><select className="min-h-11 rounded-xl border bg-white px-4 text-sm font-bold" onChange={(event) => setStatusFilter(event.target.value as AgencyBidRecord["status"] | "ALL")} value={statusFilter}><option value="ALL">All statuses</option><option value="SUBMITTED">Submitted</option><option value="SHORTLISTED">Shortlisted</option><option value="ACCEPTED">Accepted</option><option value="REJECTED">Rejected</option><option value="WITHDRAWN">Withdrawn</option></select></div>
        <div className="divide-y divide-movenet-border">{visibleBids.length ? visibleBids.map((bid) => <article className="grid gap-5 p-5 lg:grid-cols-[1.2fr_0.8fr_auto] lg:items-center" key={bid.bidId}><div><div className="flex flex-wrap items-center gap-2"><span className={`rounded-full px-3 py-1 text-xs font-extrabold ${bidStyle[bid.status]}`}>{bid.status.toLowerCase()}</span><span className="text-xs font-bold text-movenet-muted">{bid.bidId}</span></div><h2 className="mt-3 text-lg font-extrabold text-movenet-text">{bid.route}</h2><p className="mt-1 text-xs text-movenet-muted">Shipment {bid.shipmentId} · Submitted {bid.submittedAt}</p></div><div className="grid grid-cols-2 gap-4"><div><p className="text-xs text-movenet-muted">Your bid</p><p className="mt-1 font-extrabold text-movenet-text">{formatInr(bid.amount)}</p></div><div><p className="text-xs text-movenet-muted">Truck and driver</p><p className="mt-1 text-xs font-extrabold text-movenet-text">{bid.truckRegistration}</p><p className="text-xs text-movenet-muted">{bid.driverName}</p></div></div><div className="flex flex-wrap gap-2 lg:justify-end"><button className="flex min-h-10 items-center gap-2 rounded-lg border border-movenet-border px-3 text-xs font-extrabold text-movenet-text"><MessageCircle className="size-4" />Message</button>{["SUBMITTED", "SHORTLISTED"].includes(bid.status) ? <button className="min-h-10 rounded-lg px-3 text-xs font-extrabold text-red-700 hover:bg-red-50" onClick={() => withdrawBid(bid.bidId)} type="button">Withdraw bid</button> : null}</div></article>) : <div className="px-6 py-16 text-center"><CircleDollarSign className="mx-auto size-9 text-movenet-muted" /><h2 className="mt-4 text-lg font-extrabold text-movenet-text">No bids found</h2><p className="mt-2 text-sm text-movenet-muted">Change the search or status filter.</p></div>}</div>
      </section>
    </DashboardShell>
  );
};

const Metric = ({ label, value }: { label: string; value: number | string }) => <article className="rounded-2xl border border-movenet-border bg-white p-5 shadow-sm"><div className="flex items-center justify-between gap-4"><div><p className="text-xs font-bold text-movenet-muted">{label}</p><p className="mt-2 text-2xl font-extrabold text-movenet-text">{value}</p></div><span className="flex size-11 items-center justify-center rounded-xl bg-movenet-mint text-movenet-emerald">{label === "Active bids" ? <Truck className="size-5" /> : <CircleDollarSign className="size-5" />}</span></div></article>;
