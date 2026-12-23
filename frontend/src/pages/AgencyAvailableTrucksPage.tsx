import { CheckCircle2, LayoutDashboard, Truck, UserRound } from "lucide-react";

import { DashboardShell, type DashboardNavigationItem } from "../components/layout/DashboardShell";
import { agencyFleet } from "../features/load-board/loadBoardData";

const navigationItems: DashboardNavigationItem[] = [
  { icon: LayoutDashboard, label: "Overview", to: "/dashboard/agency" }
];

export const AgencyAvailableTrucksPage = () => {
  const availableTrucks = agencyFleet.filter((truck) => truck.status === "AVAILABLE");

  return <DashboardShell navigationItems={navigationItems} roleLabel="Truck agency workspace" title="Available Trucks">
    <section className="rounded-2xl border border-movenet-border bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><div><h2 className="text-xl font-extrabold text-movenet-text">Ready for new bids</h2><p className="mt-2 text-sm text-movenet-muted">Only active, available trucks are shown here. Driver and capacity checks happen again when you place a bid.</p></div><span className="rounded-full bg-movenet-mint px-3 py-1.5 text-xs font-extrabold text-movenet-emerald">{availableTrucks.length} available</span></div>
      <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">{availableTrucks.map((truck) => <article className="rounded-2xl border border-movenet-border p-5" key={truck.id}><div className="flex items-start justify-between gap-3"><span className="flex size-11 items-center justify-center rounded-xl bg-movenet-mint text-movenet-emerald"><Truck className="size-5" /></span><span className="inline-flex items-center gap-1 rounded-full bg-movenet-success-soft px-3 py-1 text-xs font-extrabold text-movenet-success"><CheckCircle2 className="size-3.5" />Available</span></div><h2 className="mt-4 text-lg font-extrabold text-movenet-text">{truck.registrationNumber}</h2><p className="mt-1 text-sm text-movenet-muted">{truck.type} · {truck.model}</p><div className="mt-5 grid grid-cols-2 gap-3 rounded-xl bg-movenet-surface p-4"><div><p className="text-xs text-movenet-muted">Capacity</p><p className="mt-1 text-xs font-extrabold text-movenet-text">{truck.capacityKg.toLocaleString("en-IN")} kg</p></div><div><p className="text-xs text-movenet-muted">Driver</p><p className="mt-1 flex items-center gap-1 text-xs font-extrabold text-movenet-text"><UserRound className="size-3.5" />{truck.driverName ?? "Required"}</p></div></div></article>)}</div>
    </section>
  </DashboardShell>;
};
