import {
  CheckCircle2,
  Gauge,
  LayoutDashboard,
  Plus,
  Search,
  Truck,
  UserRound,
  Wrench
} from "lucide-react";
import { type FormEvent, useState } from "react";

import {
  DashboardShell,
  type DashboardNavigationItem
} from "../components/layout/DashboardShell";
import { Modal } from "../components/ui/Modal";
import {
  agencyFleet,
  type FleetTruck
} from "../features/load-board/loadBoardData";
import { agencyDrivers } from "../features/operations/operationsData";

const navigationItems: DashboardNavigationItem[] = [
  { icon: LayoutDashboard, label: "Overview", to: "/dashboard/agency" }
];

const statusClasses: Record<FleetTruck["status"], string> = {
  ASSIGNED: "bg-blue-50 text-blue-700",
  AVAILABLE: "bg-movenet-success-soft text-movenet-success",
  UNAVAILABLE: "bg-slate-100 text-slate-600"
};

export const AgencyFleetPage = () => {
  const [trucks, setTrucks] = useState<FleetTruck[]>(agencyFleet);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<FleetTruck["status"] | "ALL">("ALL");
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const visibleTrucks = trucks.filter((truck) => {
    const haystack = `${truck.registrationNumber} ${truck.type} ${truck.model} ${truck.driverName ?? ""}`.toLowerCase();
    return (
      (!query.trim() || haystack.includes(query.trim().toLowerCase())) &&
      (statusFilter === "ALL" || truck.status === statusFilter)
    );
  });

  const handleAddTruck = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const registrationNumber = String(data.get("registrationNumber") ?? "").trim().toUpperCase();
    const type = String(data.get("type") ?? "");
    const model = String(data.get("model") ?? "").trim();
    const year = Number(data.get("year"));
    const capacityKg = Number(data.get("capacityKg"));
    const driverName = String(data.get("driverName") ?? "").trim() || null;

    if (!registrationNumber || !type || !model || year < 1990 || capacityKg <= 0) return;
    if (trucks.some((truck) => truck.registrationNumber === registrationNumber)) {
      setMessage("A truck with this registration number already exists in the preview fleet.");
      return;
    }

    setTrucks((current) => [
      {
        capacityKg,
        driverName,
        id: `TRK-${Date.now().toString().slice(-5)}`,
        model,
        registrationNumber,
        status: "AVAILABLE",
        type,
        year
      },
      ...current
    ]);
    setMessage(`${registrationNumber} was added to the frontend preview fleet.`);
    form.reset();
    setIsAddOpen(false);
  };

  const toggleAvailability = (truckId: string) => {
    setTrucks((current) =>
      current.map((truck) =>
        truck.id === truckId && truck.status !== "ASSIGNED"
          ? { ...truck, status: truck.status === "AVAILABLE" ? "UNAVAILABLE" : "AVAILABLE" }
          : truck
      )
    );
  };

  return (
    <DashboardShell navigationItems={navigationItems} roleLabel="Truck agency workspace" title="My Fleet">
      <div className="grid gap-4 sm:grid-cols-3">
        <Metric icon={<Truck className="size-5" />} label="Total trucks" value={trucks.length} />
        <Metric icon={<CheckCircle2 className="size-5" />} label="Available" value={trucks.filter((truck) => truck.status === "AVAILABLE").length} />
        <Metric icon={<Gauge className="size-5" />} label="Total capacity" value={`${trucks.reduce((total, truck) => total + truck.capacityKg, 0).toLocaleString("en-IN")} kg`} />
      </div>

      {message ? <p className="mt-5 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-900" role="status">{message}</p> : null}

      <section className="mt-6 rounded-2xl border border-movenet-border bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-movenet-border p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="flex w-full flex-col gap-3 sm:flex-row">
            <label className="relative w-full max-w-md"><span className="sr-only">Search fleet</span><Search className="absolute left-4 top-1/2 size-4 -translate-y-1/2 text-movenet-muted" /><input className="min-h-11 w-full rounded-xl border bg-movenet-surface pl-10 pr-4 text-sm" onChange={(event) => setQuery(event.target.value)} placeholder="Search registration, model, or driver…" value={query} /></label>
            <select className="min-h-11 rounded-xl border bg-white px-4 text-sm font-bold" onChange={(event) => setStatusFilter(event.target.value as FleetTruck["status"] | "ALL")} value={statusFilter}><option value="ALL">All statuses</option><option value="AVAILABLE">Available</option><option value="ASSIGNED">Assigned</option><option value="UNAVAILABLE">Unavailable</option></select>
          </div>
          <button className="flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-movenet-emerald px-4 text-sm font-extrabold text-white hover:bg-[#d94a17]" onClick={() => setIsAddOpen(true)} type="button"><Plus className="size-4" />Add truck</button>
        </div>

        <div className="grid gap-4 p-4 md:grid-cols-2 2xl:grid-cols-3 sm:p-5">
          {visibleTrucks.map((truck) => (
            <article className="rounded-2xl border border-movenet-border p-5" key={truck.id}>
              <div className="flex items-start justify-between gap-3"><span className="flex size-11 items-center justify-center rounded-xl bg-movenet-mint text-movenet-emerald"><Truck className="size-5" /></span><span className={`rounded-full px-3 py-1 text-xs font-extrabold ${statusClasses[truck.status]}`}>{truck.status.toLowerCase()}</span></div>
              <h2 className="mt-4 text-lg font-extrabold text-movenet-text">{truck.registrationNumber}</h2>
              <p className="mt-1 text-sm text-movenet-muted">{truck.model} · {truck.year}</p>
              <dl className="mt-5 grid grid-cols-2 gap-3 rounded-xl bg-movenet-surface p-4"><div><dt className="text-xs text-movenet-muted">Truck type</dt><dd className="mt-1 text-xs font-extrabold text-movenet-text">{truck.type}</dd></div><div><dt className="text-xs text-movenet-muted">Capacity</dt><dd className="mt-1 text-xs font-extrabold text-movenet-text">{truck.capacityKg.toLocaleString("en-IN")} kg</dd></div><div className="col-span-2"><dt className="text-xs text-movenet-muted">Assigned driver</dt><dd className="mt-1 flex items-center gap-2 text-xs font-extrabold text-movenet-text"><UserRound className="size-3.5" />{truck.driverName ?? "No driver assigned"}</dd></div></dl>
              <button className="mt-4 min-h-10 w-full rounded-lg border border-movenet-border text-xs font-extrabold text-movenet-text hover:bg-movenet-cloud disabled:opacity-50" disabled={truck.status === "ASSIGNED"} onClick={() => toggleAvailability(truck.id)} type="button">{truck.status === "AVAILABLE" ? "Mark unavailable" : truck.status === "ASSIGNED" ? "Assigned to job" : "Mark available"}</button>
            </article>
          ))}
          {visibleTrucks.length === 0 ? <div className="py-12 text-center md:col-span-2 2xl:col-span-3"><Truck className="mx-auto size-9 text-movenet-muted" /><h2 className="mt-4 text-lg font-extrabold text-movenet-text">No trucks found</h2><p className="mt-2 text-sm text-movenet-muted">Change the search or status filter.</p></div> : null}
        </div>
      </section>

      <Modal isOpen={isAddOpen} onClose={() => setIsAddOpen(false)} title="Add truck">
        <form className="space-y-4" onSubmit={handleAddTruck}>
          <Field label="Registration number"><input className={controlClass} name="registrationNumber" placeholder="UK07TA4821" required /></Field>
          <div className="grid gap-4 sm:grid-cols-2"><Field label="Truck type"><select className={controlClass} name="type" required><option value="">Select type</option><option>Mini truck</option><option>Pickup truck</option><option>Container truck</option><option>Open-body truck</option><option>Closed-body truck</option><option>Flatbed truck</option><option>Refrigerated truck</option><option>Tanker</option><option>Trailer</option></select></Field><Field label="Year of build"><input className={controlClass} max="2026" min="1990" name="year" placeholder="2024" required type="number" /></Field></div>
          <Field label="Manufacturer and model"><input className={controlClass} name="model" placeholder="Tata 407 Gold SFC" required /></Field>
          <Field label="Carrying capacity (kg)"><input className={controlClass} min="1" name="capacityKg" placeholder="5000" required type="number" /></Field>
          <Field label="Assign driver (optional)"><select className={controlClass} name="driverName"><option value="">Assign later</option>{agencyDrivers.filter((driver) => driver.status === "ACTIVE").map((driver) => <option key={driver.id}>{driver.name}</option>)}</select></Field>
          <div className="flex items-start gap-2 rounded-xl border border-orange-200 bg-orange-50 p-3 text-xs leading-5 text-orange-900"><Wrench className="mt-0.5 size-4 shrink-0" />Truck details are added only to this page’s frontend state. Backend fleet creation will be connected later.</div>
          <button className="min-h-12 w-full rounded-xl bg-movenet-emerald text-sm font-extrabold text-white" type="submit">Add preview truck</button>
        </form>
      </Modal>
    </DashboardShell>
  );
};

const controlClass = "min-h-11 w-full rounded-xl border bg-white px-4 text-sm text-movenet-text";
const Field = ({ children, label }: { children: React.ReactNode; label: string }) => <label className="block"><span className="mb-2 block text-sm font-bold text-movenet-text">{label}</span>{children}</label>;
const Metric = ({ icon, label, value }: { icon: React.ReactNode; label: string; value: number | string }) => <article className="rounded-2xl border border-movenet-border bg-white p-5 shadow-sm"><div className="flex items-center justify-between"><div><p className="text-xs font-bold text-movenet-muted">{label}</p><p className="mt-2 text-2xl font-extrabold text-movenet-text">{value}</p></div><span className="flex size-11 items-center justify-center rounded-xl bg-movenet-mint text-movenet-emerald">{icon}</span></div></article>;
