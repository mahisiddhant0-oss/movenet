import { BadgeCheck, Building2, LayoutDashboard, Save, ShieldCheck, UserRound } from "lucide-react";
import { type FormEvent, useState } from "react";

import { useAuth } from "../app/providers/AuthProvider";
import {
  DashboardShell,
  type DashboardNavigationItem
} from "../components/layout/DashboardShell";
import { loadShipperProfile, saveShipperProfile } from "../features/shipments/shipperProfileStorage";

type WorkspaceRole = "shipper" | "agency";
const controlClass = "min-h-11 w-full rounded-xl border bg-white px-4 text-sm text-movenet-text";

export const WorkspaceProfilePage = ({ role }: { role: WorkspaceRole }) => {
  const { user } = useAuth();
  const [message, setMessage] = useState<string | null>(null);
  const [shipperProfile] = useState(() => loadShipperProfile());
  const navigationItems: DashboardNavigationItem[] = [
    { icon: LayoutDashboard, label: "Overview", to: `/dashboard/${role}` }
  ];

  const saveProfile = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);

    if (role === "shipper") {
      const saved = saveShipperProfile({
        businessAddress: String(formData.get("businessAddress") ?? "").trim(),
        businessName: String(formData.get("businessName") ?? "").trim(),
        email: String(formData.get("email") ?? "").trim(),
        fullName: String(formData.get("fullName") ?? "").trim(),
        phone: String(formData.get("phone") ?? "").trim()
      });
      setMessage(saved ? "Your shipper profile was saved in this browser and will prefill future shipments." : "We could not save this profile in your browser. Please try again.");
      return;
    }

    setMessage("Profile changes were saved only in the frontend preview. No backend record was updated.");
  };

  return (
    <DashboardShell navigationItems={navigationItems} roleLabel={role === "shipper" ? "Shipper workspace" : "Truck agency workspace"} title="Profile & Settings">
      {message ? <p className="mb-5 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-900" role="status">{message}</p> : null}
      <div className="grid gap-6 xl:grid-cols-[280px_1fr]">
        <aside className="rounded-2xl border border-movenet-border bg-white p-6 text-center shadow-sm"><span className="mx-auto flex size-20 items-center justify-center rounded-full bg-movenet-mint text-movenet-emerald">{role === "agency" ? <Building2 className="size-8" /> : <UserRound className="size-8" />}</span><h2 className="mt-4 text-lg font-extrabold text-movenet-text">{user?.fullName ?? "MoveNet user"}</h2><p className="mt-1 text-sm text-movenet-muted">{user?.email}</p><span className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1.5 text-xs font-extrabold text-amber-800"><BadgeCheck className="size-4" />Verification pending</span><p className="mt-5 text-xs leading-5 text-movenet-muted">Profile verification will only become trusted after the backend document and OTP flows are connected.</p></aside>
        <form className="rounded-2xl border border-movenet-border bg-white p-5 shadow-sm sm:p-7" onSubmit={saveProfile}><h2 className="text-xl font-extrabold text-movenet-text">{role === "agency" ? "Agency details" : "Shipper details"}</h2><p className="mt-2 text-sm text-movenet-muted">Manage the official information used across your workspace.</p><div className="mt-7 grid gap-5 sm:grid-cols-2"><Field label={role === "agency" ? "Owner or representative" : "Full name"}><input className={controlClass} defaultValue={shipperProfile?.fullName || user?.fullName} name="fullName" required /></Field>{role === "agency" ? <Field label="Agency name"><input className={controlClass} defaultValue="Doon Valley Carriers" required /></Field> : <Field label="Business name (optional)"><input className={controlClass} defaultValue={shipperProfile?.businessName} name="businessName" placeholder="Your company" /></Field>}<Field label="Official email"><input className={controlClass} defaultValue={shipperProfile?.email || user?.email} name="email" required type="email" /></Field><Field label="Official phone"><input className={controlClass} defaultValue={shipperProfile?.phone} name="phone" placeholder="+91 98765 43210" required type="tel" /> </Field>{role === "agency" ? <Field label="GST number"><input className={controlClass} placeholder="05ABCDE1234F1Z5" required /></Field> : null}<div className={role === "agency" ? "" : "sm:col-span-2"}><Field label="Business address"><textarea className="min-h-24 w-full rounded-xl border p-4 text-sm" defaultValue={shipperProfile?.businessAddress} name="businessAddress" placeholder="Official business address" required /></Field></div></div><div className="mt-6 flex items-start gap-3 rounded-xl border border-blue-200 bg-blue-50 p-4 text-xs leading-5 text-blue-900"><ShieldCheck className="mt-0.5 size-4 shrink-0" />Official email, phone and GST verification are represented as pending until backend verification exists.</div><button className="mt-6 flex min-h-12 items-center gap-2 rounded-xl bg-movenet-emerald px-5 text-sm font-extrabold text-white" type="submit"><Save className="size-4" />Save preview changes</button></form>
      </div>
    </DashboardShell>
  );
};

const Field = ({ children, label }: { children: React.ReactNode; label: string }) => <label className="block"><span className="mb-2 block text-sm font-bold text-movenet-text">{label}</span>{children}</label>;
