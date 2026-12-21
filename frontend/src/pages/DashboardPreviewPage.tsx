import {
  Building2,
  ClipboardList,
  Route,
  Truck,
  UsersRound,
  type LucideIcon
} from "lucide-react";
import { type FormEvent, useCallback, useEffect, useState } from "react";

import { useAuth } from "../app/providers/AuthProvider";
import {
  DashboardShell,
  type DashboardNavigationItem
} from "../components/layout/DashboardShell";
import { EmptyState, ErrorState, LoadingState } from "../components/ui/DataState";
import { DataTable, type DataTableColumn } from "../components/ui/DataTable";
import { DashboardSkeleton } from "../components/ui/LoadingSkeleton";
import { StatusBadge } from "../components/ui/StatusBadge";
import {
  getAgencyOverview,
  getAdminOverview,
  getMyLoads,
  createAgencyProfile,
  type AdminOverview,
  type AvailabilitySummary,
  type LoadSummary
} from "../features/marketplace/marketplaceApi";
import { getApiErrorMessage } from "../lib/api";

export type DashboardRole = "admin" | "agency" | "shipper";

type MetricCardProps = {
  description: string;
  icon: LucideIcon;
  label: string;
  value: number | string;
};

type LoadWorkspaceState = { loads: LoadSummary[]; total: number };

type AgencyWorkspaceState = {
  agencyName: string | null;
  availabilities: AvailabilitySummary[];
  drivers: number;
  trucks: number;
};

type AdminWorkspaceState = AdminOverview;

const navigationItems: DashboardNavigationItem[] = [
  { icon: ClipboardList, label: "Shipper workspace", to: "/dashboard/shipper" },
  { icon: Truck, label: "Agency workspace", to: "/dashboard/agency" },
  { icon: Building2, label: "Admin workspace", to: "/dashboard/admin" }
];

const dateTimeFormatter = new Intl.DateTimeFormat("en-IN", {
  dateStyle: "medium",
  timeStyle: "short"
});

const MetricCard = ({ description, icon: Icon, label, value }: MetricCardProps) => (
  <article className="border border-movenet-border bg-white p-6 shadow-sm">
    <div className="flex items-start justify-between gap-4">
      <div>
        <p className="text-sm font-medium text-movenet-muted">{label}</p>
        <p className="mt-2 text-3xl font-bold tracking-tight text-movenet-forest">{value}</p>
      </div>
      <span className="flex size-10 items-center justify-center rounded-xl bg-movenet-mint text-movenet-emerald">
        <Icon aria-hidden="true" className="size-5" />
      </span>
    </div>
    <p className="mt-4 text-sm leading-6 text-movenet-muted">{description}</p>
  </article>
);

const loadStatusVariant = (status: LoadSummary["status"]): "neutral" | "success" | "warning" => {
  if (status === "OPEN") return "success";
  if (status === "BOOKED") return "neutral";
  return "warning";
};

const availabilityStatusVariant = (
  status: AvailabilitySummary["status"]
): "success" | "warning" => (status === "PUBLISHED" ? "success" : "warning");

const loadColumns: DataTableColumn<LoadSummary>[] = [
  {
    id: "shipment",
    header: "Shipment",
    cell: (load) => (
      <div>
        <p className="font-semibold text-movenet-forest">{load.title}</p>
        <p className="mt-1 text-xs text-movenet-muted">
          {load.requiredCapacityKg.toLocaleString("en-IN")} kg required
        </p>
      </div>
    )
  },
  {
    id: "route",
    header: "Route",
    cell: (load) => <span>{load.pickupLabel} to {load.deliveryLabel}</span>
  },
  {
    id: "status",
    header: "Status",
    cell: (load) => (
      <StatusBadge variant={loadStatusVariant(load.status)}>
        {load.status.toLowerCase()}
      </StatusBadge>
    )
  }
];

const availabilityColumns: DataTableColumn<AvailabilitySummary>[] = [
  {
    id: "route",
    header: "Planned route",
    cell: (availability) => (
      <div>
        <p className="font-semibold text-movenet-forest">
          {availability.originLabel} to {availability.destinationLabel}
        </p>
        <p className="mt-1 text-xs text-movenet-muted">
          Available from {dateTimeFormatter.format(new Date(availability.availableFrom))}
        </p>
      </div>
    )
  },
  {
    id: "until",
    header: "Available until",
    cell: (availability) => dateTimeFormatter.format(new Date(availability.availableUntil))
  },
  {
    id: "status",
    header: "Status",
    cell: (availability) => (
      <StatusBadge variant={availabilityStatusVariant(availability.status)}>
        {availability.status.toLowerCase()}
      </StatusBadge>
    )
  }
];

type DashboardPreviewPageProps = { role: DashboardRole };

export const DashboardPreviewPage = ({ role }: DashboardPreviewPageProps) => {
  const { accessToken } = useAuth();
  const [agencyWorkspace, setAgencyWorkspace] = useState<AgencyWorkspaceState | null>(null);
  const [adminWorkspace, setAdminWorkspace] = useState<AdminWorkspaceState | null>(null);
  const [loadWorkspace, setLoadWorkspace] = useState<LoadWorkspaceState | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreatingAgency, setIsCreatingAgency] = useState(false);
  const [agencySetupMessage, setAgencySetupMessage] = useState<string | null>(null);

  const loadWorkspaceData = useCallback(async (): Promise<void> => {
    if (!accessToken) return;

    setIsLoading(true);
    setErrorMessage(null);

    try {
      if (role === "admin") {
        setAdminWorkspace(await getAdminOverview(accessToken));
      } else if (role === "shipper") {
        const result = await getMyLoads(accessToken);
        setLoadWorkspace({ loads: result.loads, total: result.pagination.total });
      } else {
        const result = await getAgencyOverview(accessToken);
        setAgencyWorkspace({
          agencyName: result.agency?.businessName ?? null,
          availabilities: result.availabilities,
          drivers: result.drivers.length,
          trucks: result.trucks.length
        });
      }
    } catch (error) {
      setErrorMessage(
        getApiErrorMessage(error, "We could not load this workspace. Please try again.")
      );
    } finally {
      setIsLoading(false);
    }
  }, [accessToken, role]);

  useEffect(() => {
    void loadWorkspaceData();
  }, [loadWorkspaceData]);

  const handleAgencyProfileSetup = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();

    if (!accessToken) return;

    const form = event.currentTarget;
    const formData = new FormData(form);
    const businessName = formData.get("businessName");
    const contactPhone = formData.get("contactPhone");
    const description = formData.get("description");

    if (typeof businessName !== "string" || typeof contactPhone !== "string") {
      setAgencySetupMessage("Enter your agency name and contact phone number.");
      return;
    }

    setAgencySetupMessage(null);
    setIsCreatingAgency(true);

    try {
      await createAgencyProfile(accessToken, {
        businessName: businessName.trim(),
        contactPhone: contactPhone.trim(),
        ...(typeof description === "string" && description.trim()
          ? { description: description.trim() }
          : {})
      });
      form.reset();
      await loadWorkspaceData();
    } catch (error) {
      setAgencySetupMessage(
        getApiErrorMessage(error, "We could not create your agency profile. Please try again.")
      );
    } finally {
      setIsCreatingAgency(false);
    }
  };

  const roleNavigationItems = navigationItems.filter(
    (item) => item.to === `/dashboard/${role}`
  );
  const roleLabel =
    role === "agency"
      ? "Transport agency workspace"
      : role === "shipper"
        ? "Shipper workspace"
        : "Platform administration workspace";

  const content = (() => {
    if (role === "admin" && adminWorkspace) {
      return (
        <>
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            <MetricCard description="Registered platform accounts." icon={UsersRound} label="Users" value={adminWorkspace.users} />
            <MetricCard description="Agency profiles awaiting review." icon={Building2} label="Pending verification" value={adminWorkspace.pendingAgencies} />
            <MetricCard description="Open loads eligible for marketplace activity." icon={ClipboardList} label="Open loads" value={adminWorkspace.openLoads} />
            <MetricCard description="Confirmed and completed booking records." icon={Route} label="Bookings" value={adminWorkspace.bookings} />
          </div>
          <section className="mt-8 border border-movenet-border bg-white p-6 shadow-sm" aria-labelledby="oversight-heading">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-xl font-bold tracking-tight text-movenet-text" id="oversight-heading">Platform oversight</h3>
                <p className="mt-2 max-w-2xl text-sm leading-6 text-movenet-muted">
                  Live platform totals are connected. Agency verification, account-status changes, audit logs, and detailed records are available through the protected administration API.
                </p>
              </div>
              <StatusBadge variant="success">Live API data</StatusBadge>
            </div>
            <dl className="mt-6 grid gap-4 border-t border-movenet-border pt-5 sm:grid-cols-2">
              <div>
                <dt className="text-sm text-movenet-muted">Agency profiles</dt>
                <dd className="mt-1 text-2xl font-bold text-movenet-forest">{adminWorkspace.agencies}</dd>
              </div>
              <div>
                <dt className="text-sm text-movenet-muted">Active trucks</dt>
                <dd className="mt-1 text-2xl font-bold text-movenet-forest">{adminWorkspace.activeTrucks}</dd>
              </div>
            </dl>
          </section>
        </>
      );
    }

    if (isLoading) {
      return (
        <div className="space-y-5">
          <LoadingState
            description="Retrieving only the marketplace records available to your account."
            title="Loading your workspace"
          />
          <DashboardSkeleton />
        </div>
      );
    }

    if (errorMessage) {
      return (
        <ErrorState
          action={
            <button
              className="rounded-xl bg-movenet-forest px-4 py-2 text-sm font-semibold text-white"
              onClick={() => void loadWorkspaceData()}
              type="button"
            >
              Try again
            </button>
          }
          description={errorMessage}
          title="Unable to load workspace data"
        />
      );
    }

    if (role === "shipper" && loadWorkspace) {
      return (
        <>
          <div className="grid gap-5 sm:grid-cols-2">
            <MetricCard
              description="Load records created by your shipper account."
              icon={ClipboardList}
              label="My shipments"
              value={loadWorkspace.total}
            />
            <MetricCard
              description="Open records can be considered for future matching."
              icon={Route}
              label="Next step"
              value="Match later"
            />
          </div>
          <section aria-labelledby="shipments-heading" className="mt-8">
            <div className="mb-4 flex items-end justify-between gap-4">
              <div>
                <h2 className="text-2xl font-bold tracking-tight text-movenet-text" id="shipments-heading">
                  Recent shipments
                </h2>
                <p className="mt-2 text-sm text-movenet-muted">Your latest five shipment requests.</p>
              </div>
              <StatusBadge variant="success">Live API data</StatusBadge>
            </div>
            <DataTable
              caption="Recent shipment requests"
              columns={loadColumns}
              emptyContent={<EmptyState description="Create your first shipment through the load API to see it here." title="No shipments yet" />}
              getRowKey={(load) => load.id}
              rows={loadWorkspace.loads}
            />
          </section>
        </>
      );
    }

    if (role === "agency" && agencyWorkspace) {
      if (!agencyWorkspace.agencyName) {
        return (
          <section className="border border-movenet-border bg-white p-6 shadow-sm sm:p-8" aria-labelledby="agency-setup-heading">
            <StatusBadge variant="warning">One-time setup</StatusBadge>
            <h2 className="mt-4 text-2xl font-bold tracking-tight text-movenet-text" id="agency-setup-heading">
              Create your agency profile
            </h2>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-movenet-muted">
              Add the operating details for your transport business. This lets MoveNet safely scope trucks, drivers, and planned routes to your agency.
            </p>

            <form className="mt-7 grid gap-5 sm:grid-cols-2" onSubmit={(event) => void handleAgencyProfileSetup(event)}>
              <div>
                <label className="mb-2 block text-sm font-semibold text-movenet-text" htmlFor="businessName">
                  Agency name
                </label>
                <input
                  className="w-full border border-movenet-border bg-white px-4 py-3 text-sm text-movenet-text placeholder:text-movenet-muted/70 focus:border-movenet-emerald focus:outline-none"
                  id="businessName"
                  name="businessName"
                  placeholder="Example Transport Services"
                  required
                  type="text"
                />
              </div>
              <div>
                <label className="mb-2 block text-sm font-semibold text-movenet-text" htmlFor="contactPhone">
                  Contact phone
                </label>
                <input
                  className="w-full border border-movenet-border bg-white px-4 py-3 text-sm text-movenet-text placeholder:text-movenet-muted/70 focus:border-movenet-emerald focus:outline-none"
                  id="contactPhone"
                  name="contactPhone"
                  placeholder="+91 98765 43210"
                  required
                  type="tel"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-2 block text-sm font-semibold text-movenet-text" htmlFor="description">
                  Brief description <span className="font-normal text-movenet-muted">(optional)</span>
                </label>
                <textarea
                  className="min-h-28 w-full border border-movenet-border bg-white px-4 py-3 text-sm text-movenet-text placeholder:text-movenet-muted/70 focus:border-movenet-emerald focus:outline-none"
                  id="description"
                  name="description"
                  placeholder="Describe the fleet or regions your agency serves."
                />
              </div>
              {agencySetupMessage ? (
                <p className="sm:col-span-2 text-sm font-medium text-movenet-danger" role="alert">
                  {agencySetupMessage}
                </p>
              ) : null}
              <div className="sm:col-span-2">
                <button
                  className="rounded-none bg-movenet-forest px-5 py-3 text-sm font-semibold text-white hover:bg-movenet-emerald disabled:cursor-not-allowed disabled:opacity-60"
                  disabled={isCreatingAgency}
                  type="submit"
                >
                  {isCreatingAgency ? "Creating profile…" : "Create agency profile"}
                </button>
              </div>
            </form>
          </section>
        );
      }

      return (
        <>
          <div className="flex flex-col justify-between gap-4 border border-movenet-border bg-white p-6 shadow-sm sm:flex-row sm:items-end">
            <div>
              <p className="text-sm font-medium text-movenet-muted">Agency profile</p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-movenet-text">
                {agencyWorkspace.agencyName ?? "Profile not created"}
              </h2>
              <p className="mt-2 text-sm leading-6 text-movenet-muted">
                {agencyWorkspace.agencyName
                  ? "Fleet records below are scoped to this agency."
                  : "Create your agency profile before adding fleet records."}
              </p>
            </div>
            <StatusBadge variant={agencyWorkspace.agencyName ? "success" : "warning"}>
              {agencyWorkspace.agencyName ? "Profile ready" : "Action required"}
            </StatusBadge>
          </div>
          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <MetricCard description="Registered agency trucks, up to the current page limit." icon={Truck} label="Fleet records" value={agencyWorkspace.trucks} />
            <MetricCard description="Registered agency drivers, up to the current page limit." icon={UsersRound} label="Driver records" value={agencyWorkspace.drivers} />
          </div>
          <section aria-labelledby="availability-heading" className="mt-8">
            <div className="mb-4 flex items-end justify-between gap-4">
              <div>
                <h2 className="text-2xl font-bold tracking-tight text-movenet-text" id="availability-heading">
                  Published availability
                </h2>
                <p className="mt-2 text-sm text-movenet-muted">The next five planned routes from your agency.</p>
              </div>
              <StatusBadge variant="success">Live API data</StatusBadge>
            </div>
            <DataTable
              caption="Published truck availability"
              columns={availabilityColumns}
              emptyContent={<EmptyState description="Publish a truck route and time window through the availability API to see it here." title="No availability yet" />}
              getRowKey={(availability) => availability.id}
              rows={agencyWorkspace.availabilities}
            />
          </section>
        </>
      );
    }

    return null;
  })();

  return (
    <DashboardShell navigationItems={roleNavigationItems} roleLabel={roleLabel} title="MoveNet workspace">
      <section aria-labelledby="workspace-heading">
        <div className="flex flex-col justify-between gap-5 border-b-2 border-movenet-forest pb-7 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-3xl font-bold tracking-tight text-movenet-text sm:text-4xl" id="workspace-heading">
              {role === "agency"
                ? "Operational clarity for every route."
                : role === "shipper"
                  ? "Plan each shipment with clarity."
                  : "Reliable marketplace oversight."}
            </h2>
            <p className="mt-4 max-w-2xl text-base leading-7 text-movenet-muted">
              {role === "admin"
                ? "This protected overview surfaces live platform totals while administrative actions remain available through the authorized API."
                : "This workspace uses authenticated marketplace APIs and shows only resources your account can access."}
            </p>
          </div>
          <StatusBadge variant="success">Marketplace connected</StatusBadge>
        </div>
        <div className="mt-8">{content}</div>
      </section>
    </DashboardShell>
  );
};
