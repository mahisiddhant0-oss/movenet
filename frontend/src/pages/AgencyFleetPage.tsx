import { Archive, CheckCircle2, Gauge, LayoutDashboard, Pencil, Plus, Search, Truck, UserRound, Wrench, XCircle } from "lucide-react";
import { type FormEvent, useMemo, useState } from "react";

import { DashboardShell, type DashboardNavigationItem } from "../components/layout/DashboardShell";
import { Modal } from "../components/ui/Modal";
import { agencyFleet, type FleetTruck } from "../features/load-board/loadBoardData";
import { agencyDrivers } from "../features/operations/operationsData";

const navigationItems: DashboardNavigationItem[] = [{ icon: LayoutDashboard, label: "Overview", to: "/dashboard/agency" }];
const controlClass = "min-h-11 w-full rounded-xl border bg-white px-4 text-sm text-movenet-text";
const statusClasses: Record<FleetTruck["status"], string> = { ASSIGNED: "bg-blue-50 text-blue-700", AVAILABLE: "bg-movenet-success-soft text-movenet-success", IN_TRANSIT: "bg-purple-50 text-purple-700", RETIRED: "bg-slate-200 text-slate-700", UNAVAILABLE: "bg-slate-100 text-slate-600" };

const driverIsEligible = (name: string | null) => {
  const driver = agencyDrivers.find((candidate) => candidate.name === name);
  return Boolean(driver && driver.status === "ACTIVE" && new Date(driver.licenceExpiry) > new Date());
};

export const AgencyFleetPage = () => {
  const [trucks, setTrucks] = useState<FleetTruck[]>(agencyFleet);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<FleetTruck["status"] | "ALL">("ALL");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [message, setMessage] = useState<string | null>(null);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<FleetTruck | null>(null);
  const [retireTarget, setRetireTarget] = useState<FleetTruck | null>(null);

  const visibleTrucks = useMemo(() => trucks.filter((truck) => {
    const haystack = `${truck.registrationNumber} ${truck.type} ${truck.model} ${truck.driverName ?? ""}`.toLowerCase();
    return (!query.trim() || haystack.includes(query.trim().toLowerCase())) && (statusFilter === "ALL" || truck.status === statusFilter) && (typeFilter === "ALL" || truck.type === typeFilter);
  }), [query, statusFilter, trucks, typeFilter]);
  const availableDrivers = agencyDrivers.filter((driver) => driver.status === "ACTIVE" && new Date(driver.licenceExpiry) > new Date());

  const saveTruck = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const registrationNumber = String(data.get("registrationNumber") ?? "").trim().toUpperCase();
    const type = String(data.get("type") ?? "");
    const model = String(data.get("model") ?? "").trim();
    const year = Number(data.get("year"));
    const capacityValue = Number(data.get("capacityValue"));
    const capacityUnit = String(data.get("capacityUnit") ?? "kg");
    const driverName = String(data.get("driverName") ?? "").trim() || null;
    const status = String(data.get("status") ?? "AVAILABLE") as FleetTruck["status"];
    const capacityKg = capacityValue * (capacityUnit === "tonnes" ? 1000 : 1);
    if (!registrationNumber || !type || !model || year < 1990 || year > 2026 || capacityKg <= 0) { setMessage("Complete every required truck field with valid values."); return; }
    if (driverName && !driverIsEligible(driverName)) { setMessage("Only an active driver with a valid licence can be assigned to a truck."); return; }
    if (editTarget) {
      setTrucks((current) => current.map((truck) => truck.id === editTarget.id ? { ...truck, capacityKg, driverName, model, registrationNumber, status: truck.status === "ASSIGNED" || truck.status === "IN_TRANSIT" ? truck.status : status, type, year } : truck));
      setMessage(`${registrationNumber} was updated in the frontend preview.`);
      setEditTarget(null);
      return;
    }
    if (trucks.some((truck) => truck.registrationNumber === registrationNumber)) { setMessage("A truck with this registration number already exists in the preview fleet."); return; }
    setTrucks((current) => [{ capacityKg, driverName, id: `TRK-${Date.now().toString().slice(-5)}`, model, registrationNumber, status, type, year }, ...current]);
    setMessage(`${registrationNumber} was added to the frontend preview fleet.`);
    setIsAddOpen(false);
  };

  const toggleAvailability = (truck: FleetTruck) => {
    if (["ASSIGNED", "IN_TRANSIT", "RETIRED"].includes(truck.status)) return;
    setTrucks((current) => current.map((candidate) => candidate.id === truck.id ? { ...candidate, status: candidate.status === "AVAILABLE" ? "UNAVAILABLE" : "AVAILABLE" } : candidate));
    setMessage(`${truck.registrationNumber} is now ${truck.status === "AVAILABLE" ? "unavailable" : "available"} in this frontend preview.`);
  };
  const retireTruck = () => {
    if (!retireTarget) return;
    setTrucks((current) => current.map((truck) => truck.id === retireTarget.id ? { ...truck, status: "RETIRED" } : truck));
    setMessage(`${retireTarget.registrationNumber} was retired. It remains in fleet history and cannot be used for new bids.`);
    setRetireTarget(null);
  };

  return <DashboardShell navigationItems={navigationItems} roleLabel="Truck agency workspace" title="My Fleet">
    <div className="grid gap-4 sm:grid-cols-3"><Metric icon={<Truck className="size-5" />} label="Total trucks" value={trucks.length} /><Metric icon={<CheckCircle2 className="size-5" />} label="Bid-ready" value={trucks.filter((truck) => truck.status === "AVAILABLE" && driverIsEligible(truck.driverName)).length} /><Metric icon={<Gauge className="size-5" />} label="Total capacity" value={`${trucks.reduce((total, truck) => total + truck.capacityKg, 0).toLocaleString("en-IN")} kg`} /></div>
    {message ? <div className="mt-5 flex items-center justify-between gap-3 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-900" role="status"><span>{message}</span><button aria-label="Dismiss" onClick={() => setMessage(null)} type="button"><XCircle className="size-4" /></button></div> : null}
    <section className="mt-6 rounded-2xl border border-movenet-border bg-white shadow-sm"><div className="flex flex-col gap-3 border-b border-movenet-border p-4 sm:p-5"><div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between"><div className="flex w-full flex-col gap-3 sm:flex-row"><label className="relative w-full max-w-md"><span className="sr-only">Search fleet</span><Search className="absolute left-4 top-1/2 size-4 -translate-y-1/2 text-movenet-muted" /><input className="min-h-11 w-full rounded-xl border bg-movenet-surface pl-10 pr-4 text-sm" onChange={(event) => setQuery(event.target.value)} placeholder="Search registration, model, or driver…" value={query} /></label><select className="min-h-11 rounded-xl border bg-white px-4 text-sm font-bold" onChange={(event) => setStatusFilter(event.target.value as FleetTruck["status"] | "ALL")} value={statusFilter}><option value="ALL">All statuses</option>{(["AVAILABLE", "ASSIGNED", "IN_TRANSIT", "UNAVAILABLE", "RETIRED"] as const).map((status) => <option key={status} value={status}>{status.toLowerCase().replace("_", " ")}</option>)}</select><select className="min-h-11 rounded-xl border bg-white px-4 text-sm font-bold" onChange={(event) => setTypeFilter(event.target.value)} value={typeFilter}><option value="ALL">All truck types</option>{[...new Set(trucks.map((truck) => truck.type))].map((type) => <option key={type}>{type}</option>)}</select></div><button className="flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-movenet-emerald px-4 text-sm font-extrabold text-white hover:bg-[#d94a17]" onClick={() => setIsAddOpen(true)} type="button"><Plus className="size-4" />Add truck</button></div></div>
      <div className="grid gap-4 p-4 md:grid-cols-2 2xl:grid-cols-3 sm:p-5">{visibleTrucks.map((truck) => <article className="rounded-2xl border border-movenet-border p-5" key={truck.id}><div className="flex items-start justify-between gap-3"><span className="flex size-11 items-center justify-center rounded-xl bg-movenet-mint text-movenet-emerald"><Truck className="size-5" /></span><span className={`rounded-full px-3 py-1 text-xs font-extrabold ${statusClasses[truck.status]}`}>{truck.status.toLowerCase().replace("_", " ")}</span></div><h2 className="mt-4 text-lg font-extrabold text-movenet-text">{truck.registrationNumber}</h2><p className="mt-1 text-sm text-movenet-muted">{truck.model} · {truck.year}</p><dl className="mt-5 grid grid-cols-2 gap-3 rounded-xl bg-movenet-surface p-4"><div><dt className="text-xs text-movenet-muted">Truck type</dt><dd className="mt-1 text-xs font-extrabold text-movenet-text">{truck.type}</dd></div><div><dt className="text-xs text-movenet-muted">Capacity</dt><dd className="mt-1 text-xs font-extrabold text-movenet-text">{truck.capacityKg.toLocaleString("en-IN")} kg</dd></div><div className="col-span-2"><dt className="text-xs text-movenet-muted">Assigned driver</dt><dd className="mt-1 flex items-center gap-2 text-xs font-extrabold text-movenet-text"><UserRound className="size-3.5" />{truck.driverName ?? "No driver assigned"}</dd></div></dl>{truck.status === "AVAILABLE" && !driverIsEligible(truck.driverName) ? <p className="mt-3 text-xs font-bold text-amber-800">Driver required before this truck can bid.</p> : null}<div className="mt-4 grid grid-cols-2 gap-2"><button className="flex min-h-10 items-center justify-center gap-2 rounded-lg border border-movenet-border text-xs font-extrabold text-movenet-text hover:bg-movenet-cloud" onClick={() => setEditTarget(truck)} type="button"><Pencil className="size-3.5" />Edit</button><button className="min-h-10 rounded-lg border border-movenet-border text-xs font-extrabold text-movenet-text hover:bg-movenet-cloud disabled:opacity-50" disabled={["ASSIGNED", "IN_TRANSIT", "RETIRED"].includes(truck.status)} onClick={() => toggleAvailability(truck)} type="button">{truck.status === "AVAILABLE" ? "Mark unavailable" : truck.status === "RETIRED" ? "Retired" : "Mark available"}</button></div>{truck.status !== "RETIRED" && !["ASSIGNED", "IN_TRANSIT"].includes(truck.status) ? <button className="mt-2 flex min-h-10 w-full items-center justify-center gap-2 rounded-lg text-xs font-bold text-red-700 hover:bg-red-50" onClick={() => setRetireTarget(truck)} type="button"><Archive className="size-3.5" />Retire truck</button> : null}</article>)}{visibleTrucks.length === 0 ? <div className="py-12 text-center md:col-span-2 2xl:col-span-3"><Truck className="mx-auto size-9 text-movenet-muted" /><h2 className="mt-4 text-lg font-extrabold text-movenet-text">No trucks found</h2><p className="mt-2 text-sm text-movenet-muted">Change the search or filters.</p></div> : null}</div>
    </section>
    <TruckForm isOpen={isAddOpen || Boolean(editTarget)} onClose={() => { setIsAddOpen(false); setEditTarget(null); }} onSubmit={saveTruck} title={editTarget ? "Edit truck" : "Add truck"} truck={editTarget} availableDrivers={availableDrivers.map((driver) => driver.name)} />
    <Modal isOpen={Boolean(retireTarget)} onClose={() => setRetireTarget(null)} title="Retire truck">{retireTarget ? <div><p className="text-sm leading-6 text-movenet-muted">Retiring {retireTarget.registrationNumber} removes it from available capacity but preserves its history for previous jobs and bids.</p><button className="mt-5 min-h-11 w-full rounded-xl bg-red-700 px-4 text-sm font-extrabold text-white" onClick={retireTruck} type="button">Confirm retirement</button></div> : null}</Modal>
  </DashboardShell>;
};

const TruckForm = ({ availableDrivers, isOpen, onClose, onSubmit, title, truck }: { availableDrivers: string[]; isOpen: boolean; onClose: () => void; onSubmit: (event: FormEvent<HTMLFormElement>) => void; title: string; truck: FleetTruck | null }) => <Modal isOpen={isOpen} onClose={onClose} title={title}><form className="space-y-4" onSubmit={onSubmit}><Field label="Registration number"><input className={controlClass} defaultValue={truck?.registrationNumber} name="registrationNumber" placeholder="UK07TA4821" required /></Field><div className="grid gap-4 sm:grid-cols-2"><Field label="Truck type"><select className={controlClass} defaultValue={truck?.type ?? ""} name="type" required><option value="">Select type</option>{["Mini truck", "Pickup truck", "Container truck", "Open-body truck", "Closed-body truck", "Flatbed truck", "Refrigerated truck", "Tanker", "Trailer", "Other"].map((type) => <option key={type}>{type}</option>)}</select></Field><Field label="Year of build"><input className={controlClass} defaultValue={truck?.year} max="2026" min="1990" name="year" required type="number" /></Field></div><Field label="Manufacturer and model"><input className={controlClass} defaultValue={truck?.model} name="model" placeholder="Tata 407 Gold SFC" required /></Field><div className="grid gap-4 sm:grid-cols-[1fr_120px]"><Field label="Carrying capacity"><input className={controlClass} defaultValue={truck?.capacityKg} min="1" name="capacityValue" required type="number" /></Field><Field label="Unit"><select className={controlClass} name="capacityUnit"><option value="kg">kg</option><option value="tonnes">tonnes</option></select></Field></div><Field label="Assigned driver"><select className={controlClass} defaultValue={truck?.driverName ?? ""} name="driverName"><option value="">Assign later</option>{availableDrivers.map((driver) => <option key={driver}>{driver}</option>)}</select></Field><Field label="Availability status"><select className={controlClass} defaultValue={truck?.status === "AVAILABLE" ? "AVAILABLE" : "UNAVAILABLE"} disabled={truck?.status === "ASSIGNED" || truck?.status === "IN_TRANSIT"} name="status"><option value="AVAILABLE">Available</option><option value="UNAVAILABLE">Unavailable</option></select></Field><Field label="Truck photograph (optional)"><input accept="image/*" className="block w-full rounded-xl border border-dashed border-movenet-border p-3 text-xs" type="file" /></Field><div className="flex items-start gap-2 rounded-xl border border-orange-200 bg-orange-50 p-3 text-xs leading-5 text-orange-900"><Wrench className="mt-0.5 size-4 shrink-0" />Fleet changes are frontend preview data. Image uploads are not stored until private backend storage exists.</div><button className="min-h-12 w-full rounded-xl bg-movenet-emerald text-sm font-extrabold text-white" type="submit">{truck ? "Save preview changes" : "Add preview truck"}</button></form></Modal>;

const Field = ({ children, label }: { children: React.ReactNode; label: string }) => <label className="block"><span className="mb-2 block text-sm font-bold text-movenet-text">{label}</span>{children}</label>;
const Metric = ({ icon, label, value }: { icon: React.ReactNode; label: string; value: number | string }) => <article className="rounded-2xl border border-movenet-border bg-white p-5 shadow-sm"><div className="flex items-center justify-between"><div><p className="text-xs font-bold text-movenet-muted">{label}</p><p className="mt-2 text-2xl font-extrabold text-movenet-text">{value}</p></div><span className="flex size-11 items-center justify-center rounded-xl bg-movenet-mint text-movenet-emerald">{icon}</span></div></article>;
