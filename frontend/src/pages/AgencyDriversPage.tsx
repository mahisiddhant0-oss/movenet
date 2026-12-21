import {
  BadgeCheck,
  FileLock2,
  LayoutDashboard,
  Plus,
  Search,
  UserRound
} from "lucide-react";
import { type FormEvent, useState } from "react";

import {
  DashboardShell,
  type DashboardNavigationItem
} from "../components/layout/DashboardShell";
import { Modal } from "../components/ui/Modal";
import {
  agencyDrivers,
  maskLicence,
  type AgencyDriver
} from "../features/operations/operationsData";

const navigationItems: DashboardNavigationItem[] = [
  { icon: LayoutDashboard, label: "Overview", to: "/dashboard/agency" }
];
const controlClass = "min-h-11 w-full rounded-xl border bg-white px-4 text-sm text-movenet-text";

export const AgencyDriversPage = () => {
  const [drivers, setDrivers] = useState<AgencyDriver[]>(agencyDrivers);
  const [query, setQuery] = useState("");
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const visibleDrivers = drivers.filter((driver) =>
    `${driver.name} ${driver.phone} ${driver.licenceNumber} ${driver.truckRegistration ?? ""}`
      .toLowerCase()
      .includes(query.trim().toLowerCase())
  );

  const addDriver = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const name = String(data.get("name") ?? "").trim();
    const phone = String(data.get("phone") ?? "").trim();
    const licenceNumber = String(data.get("licenceNumber") ?? "").trim().toUpperCase();
    const licenceExpiry = String(data.get("licenceExpiry") ?? "");
    const aadhaarLastFour = String(data.get("aadhaarLastFour") ?? "").trim();
    const experienceYears = Number(data.get("experienceYears"));
    if (!name || phone.replace(/\D/g, "").length < 10 || !licenceNumber || aadhaarLastFour.length !== 4) return;

    setDrivers((current) => [
      {
        aadhaarLastFour,
        experienceYears,
        id: `DRV-${Date.now().toString().slice(-5)}`,
        licenceExpiry,
        licenceNumber,
        name,
        phone,
        status: "ACTIVE",
        truckRegistration: null,
        verified: false
      },
      ...current
    ]);
    setMessage(`${name} was added as an unverified frontend preview driver.`);
    form.reset();
    setIsAddOpen(false);
  };

  const toggleDriver = (driverId: string) => {
    setDrivers((current) =>
      current.map((driver) =>
        driver.id === driverId
          ? { ...driver, status: driver.status === "ACTIVE" ? "INACTIVE" : "ACTIVE" }
          : driver
      )
    );
  };

  return (
    <DashboardShell navigationItems={navigationItems} roleLabel="Truck agency workspace" title="Drivers">
      {message ? <p className="mb-5 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-900" role="status">{message}</p> : null}
      <section className="rounded-2xl border border-movenet-border bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-movenet-border p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <label className="relative w-full max-w-md"><span className="sr-only">Search drivers</span><Search className="absolute left-4 top-1/2 size-4 -translate-y-1/2 text-movenet-muted" /><input className="min-h-11 w-full rounded-xl border bg-movenet-surface pl-10 pr-4 text-sm" onChange={(event) => setQuery(event.target.value)} placeholder="Search driver, licence, phone, or truck…" value={query} /></label>
          <button className="flex min-h-11 items-center justify-center gap-2 rounded-xl bg-movenet-emerald px-4 text-sm font-extrabold text-white" onClick={() => setIsAddOpen(true)} type="button"><Plus className="size-4" />Add driver</button>
        </div>

        <div className="grid gap-4 p-4 lg:grid-cols-2 sm:p-5">
          {visibleDrivers.map((driver) => (
            <article className="rounded-2xl border border-movenet-border p-5" key={driver.id}>
              <div className="flex items-start gap-4">
                <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-movenet-mint text-movenet-emerald"><UserRound className="size-5" /></span>
                <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h2 className="font-extrabold text-movenet-text">{driver.name}</h2>{driver.verified ? <BadgeCheck className="size-4 text-blue-600" aria-label="Identity verified" /> : <span className="rounded-full bg-amber-50 px-2 py-1 text-[10px] font-extrabold text-amber-800">Verification pending</span>}</div><p className="mt-1 text-xs text-movenet-muted">{driver.phone} · {driver.experienceYears} years experience</p></div>
                <span className={`rounded-full px-3 py-1 text-[10px] font-extrabold ${driver.status === "ACTIVE" ? "bg-movenet-success-soft text-movenet-success" : "bg-slate-100 text-slate-600"}`}>{driver.status.toLowerCase()}</span>
              </div>
              <dl className="mt-5 grid gap-3 rounded-xl bg-movenet-surface p-4 sm:grid-cols-2"><div><dt className="text-xs text-movenet-muted">Driving licence</dt><dd className="mt-1 text-xs font-extrabold text-movenet-text">{maskLicence(driver.licenceNumber)}</dd></div><div><dt className="text-xs text-movenet-muted">Licence expiry</dt><dd className="mt-1 text-xs font-extrabold text-movenet-text">{driver.licenceExpiry}</dd></div><div><dt className="text-xs text-movenet-muted">Aadhaar</dt><dd className="mt-1 text-xs font-extrabold text-movenet-text">XXXX XXXX {driver.aadhaarLastFour}</dd></div><div><dt className="text-xs text-movenet-muted">Assigned truck</dt><dd className="mt-1 text-xs font-extrabold text-movenet-text">{driver.truckRegistration ?? "Not assigned"}</dd></div></dl>
              <button className="mt-4 min-h-10 w-full rounded-lg border border-movenet-border text-xs font-extrabold text-movenet-text hover:bg-movenet-cloud" onClick={() => toggleDriver(driver.id)} type="button">Mark {driver.status === "ACTIVE" ? "inactive" : "active"}</button>
            </article>
          ))}
          {visibleDrivers.length === 0 ? <div className="py-12 text-center lg:col-span-2"><UserRound className="mx-auto size-9 text-movenet-muted" /><h2 className="mt-4 text-lg font-extrabold text-movenet-text">No drivers found</h2><p className="mt-2 text-sm text-movenet-muted">Change the search or add a driver.</p></div> : null}
        </div>
      </section>

      <Modal isOpen={isAddOpen} onClose={() => setIsAddOpen(false)} title="Add driver">
        <form className="space-y-4" onSubmit={addDriver}>
          <Field label="Full name"><input className={controlClass} name="name" placeholder="Driver full name" required /></Field>
          <Field label="Official phone number"><input className={controlClass} name="phone" placeholder="+91 98765 43210" required type="tel" /></Field>
          <div className="grid gap-4 sm:grid-cols-2"><Field label="Driving licence number"><input className={controlClass} name="licenceNumber" required /></Field><Field label="Licence expiry"><input className={controlClass} name="licenceExpiry" required type="date" /></Field></div>
          <div className="grid gap-4 sm:grid-cols-2"><Field label="Years of experience"><input className={controlClass} min="0" name="experienceYears" required type="number" /></Field><Field label="Aadhaar last four digits"><input className={controlClass} inputMode="numeric" maxLength={4} minLength={4} name="aadhaarLastFour" pattern="[0-9]{4}" placeholder="1234" required /></Field></div>
          <Field label="Driving licence document"><input className="block w-full rounded-xl border border-dashed border-movenet-border p-3 text-xs" type="file" accept="image/*,.pdf" /></Field>
          <Field label="Aadhaar document (private verification only)"><input className="block w-full rounded-xl border border-dashed border-movenet-border p-3 text-xs" type="file" accept="image/*,.pdf" /></Field>
          <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs leading-5 text-red-900"><FileLock2 className="mt-0.5 size-4 shrink-0" />The preview never displays or persists a full Aadhaar number. File selections are not uploaded until a private backend storage flow exists.</div>
          <button className="min-h-12 w-full rounded-xl bg-movenet-emerald text-sm font-extrabold text-white" type="submit">Add preview driver</button>
        </form>
      </Modal>
    </DashboardShell>
  );
};

const Field = ({ children, label }: { children: React.ReactNode; label: string }) => <label className="block"><span className="mb-2 block text-sm font-bold text-movenet-text">{label}</span>{children}</label>;
