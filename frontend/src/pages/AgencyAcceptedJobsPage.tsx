import { CalendarDays, CheckCircle2, LayoutDashboard, MessageCircle, Truck } from "lucide-react";
import { useNavigate } from "react-router";

import { DashboardShell, type DashboardNavigationItem } from "../components/layout/DashboardShell";
import { formatInr } from "../features/load-board/loadBoardData";
import { agencyBidHistory, loadPreviewAgencyBids } from "../features/operations/operationsData";

const navigationItems: DashboardNavigationItem[] = [
  { icon: LayoutDashboard, label: "Overview", to: "/dashboard/agency" }
];

export const AgencyAcceptedJobsPage = () => {
  const navigate = useNavigate();
  const acceptedJobs = [...loadPreviewAgencyBids(), ...agencyBidHistory].filter((bid) => bid.status === "ACCEPTED");

  return <DashboardShell navigationItems={navigationItems} roleLabel="Truck agency workspace" title="Accepted Jobs">
    <div className="grid gap-4 sm:grid-cols-3"><Metric icon={<CheckCircle2 className="size-5" />} label="Accepted jobs" value={acceptedJobs.length} /><Metric icon={<Truck className="size-5" />} label="Assigned trucks" value={new Set(acceptedJobs.map((job) => job.truckRegistration)).size} /><Metric icon={<CalendarDays className="size-5" />} label="Status" value="Pre-pickup" /></div>
    <section className="mt-6 rounded-2xl border border-movenet-border bg-white shadow-sm"><div className="border-b border-movenet-border p-5"><h2 className="font-extrabold text-movenet-text">Confirmed work</h2><p className="mt-1 text-sm text-movenet-muted">Accepted jobs reserve the selected truck and driver. Tracking and proof-of-delivery are outside the current scope.</p></div><div className="divide-y divide-movenet-border">{acceptedJobs.map((job) => <article className="flex flex-col gap-5 p-5 sm:p-6 lg:flex-row lg:items-center lg:justify-between" key={job.bidId}><div><div className="flex flex-wrap items-center gap-2"><span className="rounded-full bg-movenet-success-soft px-3 py-1 text-xs font-extrabold text-movenet-success">Accepted</span><span className="text-xs font-bold text-movenet-muted">{job.shipmentId}</span></div><h2 className="mt-3 text-lg font-extrabold text-movenet-text">{job.route}</h2><p className="mt-1 text-sm text-movenet-muted">Truck {job.truckRegistration} · Driver {job.driverName}</p></div><div className="flex items-center gap-5"><div><p className="text-xs text-movenet-muted">Accepted bid</p><p className="mt-1 font-extrabold text-movenet-text">{formatInr(job.amount)}</p></div><button className="flex min-h-10 items-center gap-2 rounded-lg border border-movenet-border px-3 text-xs font-extrabold text-movenet-text hover:bg-movenet-cloud" onClick={() => navigate("/dashboard/agency/messages")} type="button"><MessageCircle className="size-4" />Message shipper</button></div></article>)}{acceptedJobs.length === 0 ? <div className="px-6 py-16 text-center"><CheckCircle2 className="mx-auto size-9 text-movenet-muted" /><h2 className="mt-4 text-lg font-extrabold text-movenet-text">No accepted jobs yet</h2><p className="mt-2 text-sm text-movenet-muted">Accepted bids will appear here and reserve the selected truck.</p></div> : null}</div></section>
  </DashboardShell>;
};

const Metric = ({ icon, label, value }: { icon: React.ReactNode; label: string; value: number | string }) => <article className="rounded-2xl border border-movenet-border bg-white p-5 shadow-sm"><div className="flex items-center justify-between gap-4"><div><p className="text-xs font-bold text-movenet-muted">{label}</p><p className="mt-2 text-2xl font-extrabold text-movenet-text">{value}</p></div><span className="flex size-11 items-center justify-center rounded-xl bg-movenet-mint text-movenet-emerald">{icon}</span></div></article>;
