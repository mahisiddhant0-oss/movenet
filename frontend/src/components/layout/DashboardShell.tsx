import {
  Bell,
  ClipboardList,
  LogOut,
  Menu,
  MessageCircle,
  PackageCheck,
  Plus,
  Search,
  Settings,
  Sparkles,
  Truck,
  UsersRound,
  Gavel,
  X,
  type LucideIcon
} from "lucide-react";
import { type ReactNode, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router";

import { useAuth } from "../../app/providers/AuthProvider";
import { getApiErrorMessage } from "../../lib/api";
import { MoveNetBrand } from "../auth/AuthScaffold";

export type DashboardNavigationItem = {
  icon: LucideIcon;
  label: string;
  to: string;
};
type DashboardShellProps = {
  children: ReactNode;
  navigationItems: DashboardNavigationItem[];
  roleLabel: string;
  title: string;
};

type WorkspaceNavigationProps = {
  items: DashboardNavigationItem[];
  onNavigate?: () => void;
};

const WorkspaceNavigation = ({ items, onNavigate }: WorkspaceNavigationProps) => {
  const workspacePath = items[0]?.to ?? "/dashboard/shipper";
  const isAgencyWorkspace = workspacePath.includes("/agency");

  return (
    <nav aria-label="Workspace navigation" className="space-y-1.5">
      {items.map(({ icon: Icon, label, to }) => (
        <NavLink
          className={({ isActive }) =>
            `flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-bold ${
              isActive
                ? "bg-movenet-emerald text-white shadow-[0_8px_20px_rgba(241,90,36,0.18)]"
                : "text-slate-300 hover:bg-white/8 hover:text-white"
            }`
          }
          end
          key={to}
          onClick={onNavigate}
          to={to}
        >
          <Icon aria-hidden="true" className="size-5" />
          {label}
        </NavLink>
      ))}

      <NavLink
        className={({ isActive }) =>
          `flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-bold ${
            isActive
              ? "bg-movenet-emerald text-white shadow-[0_8px_20px_rgba(241,90,36,0.18)]"
              : "text-slate-300 hover:bg-white/8 hover:text-white"
          }`
        }
        onClick={onNavigate}
        to={`${workspacePath}/load-board`}
      >
        <ClipboardList aria-hidden="true" className="size-5" />
        Load Board
      </NavLink>

      <WorkspaceLink Icon={Sparkles} label="AI assistant" onNavigate={onNavigate} to="/assistant" />

      {!isAgencyWorkspace ? (
        <NavLink
          className={({ isActive }) =>
            `flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-bold ${
              isActive
                ? "bg-movenet-emerald text-white shadow-[0_8px_20px_rgba(241,90,36,0.18)]"
                : "text-slate-300 hover:bg-white/8 hover:text-white"
            }`
          }
          onClick={onNavigate}
          to={`${workspacePath}/create-shipment`}
        >
          <Plus aria-hidden="true" className="size-5" />
          Create Shipment
        </NavLink>
      ) : null}

      {isAgencyWorkspace ? (
        <>
          <WorkspaceLink Icon={Truck} label="My Fleet" onNavigate={onNavigate} to={`${workspacePath}/fleet`} />
          <WorkspaceLink Icon={UsersRound} label="Drivers" onNavigate={onNavigate} to={`${workspacePath}/drivers`} />
          <WorkspaceLink Icon={Truck} label="Available Trucks" onNavigate={onNavigate} to={`${workspacePath}/available-trucks`} />
          <WorkspaceLink Icon={Gavel} label="My Bids" onNavigate={onNavigate} to={`${workspacePath}/bids`} />
          <WorkspaceLink Icon={Gavel} label="Accepted Jobs" onNavigate={onNavigate} to={`${workspacePath}/accepted-jobs`} />
        </>
      ) : (
        <>
          <WorkspaceLink Icon={PackageCheck} label="My Shipments" onNavigate={onNavigate} to={`${workspacePath}/shipments`} />
          <WorkspaceLink Icon={Gavel} label="Received Bids" onNavigate={onNavigate} to={`${workspacePath}/bids`} />
        </>
      )}

      <WorkspaceLink Icon={MessageCircle} label="Messages" onNavigate={onNavigate} to={`${workspacePath}/messages`} />
    </nav>
  );
};

const WorkspaceLink = ({
  Icon,
  label,
  onNavigate,
  to
}: {
  Icon: LucideIcon;
  label: string;
  onNavigate?: (() => void) | undefined;
  to: string;
}) => (
  <NavLink
    className={({ isActive }) =>
      `flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-bold ${
        isActive
          ? "bg-movenet-emerald text-white shadow-[0_8px_20px_rgba(241,90,36,0.18)]"
          : "text-slate-300 hover:bg-white/8 hover:text-white"
      }`
    }
    onClick={onNavigate}
    to={to}
  >
    <Icon aria-hidden="true" className="size-5" />
    {label}
  </NavLink>
);
const initialsFor = (name?: string) => {
  if (!name) return "MN";
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
};

export const DashboardShell = ({
  children,
  navigationItems,
  roleLabel,
  title
}: DashboardShellProps) => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);
  const [logoutMessage, setLogoutMessage] = useState<string | null>(null);
  const { logout, user } = useAuth();
  const navigate = useNavigate();
  const workspacePath = navigationItems[0]?.to ?? "/dashboard/shipper";
  const isShipperWorkspace = workspacePath.includes("/shipper");

  const handleLogout = async () => {
    setLogoutMessage(null);
    setIsLoggingOut(true);
    try {
      await logout();
      navigate("/login", { replace: true });
    } catch (error) {
      setLogoutMessage(
        getApiErrorMessage(error, "We could not sign you out. Please try again.")
      );
    } finally {
      setIsLoggingOut(false);
    }
  };

  const SidebarContent = ({ mobile = false }: { mobile?: boolean }) => (
    <>
      <div className="flex items-center justify-between">
        <MoveNetBrand inverse />
        {mobile ? (
          <button aria-label="Close menu" className="flex size-10 items-center justify-center rounded-xl text-slate-300 hover:bg-white/10 hover:text-white" onClick={() => setIsMobileMenuOpen(false)} type="button">
            <X className="size-5" />
          </button>
        ) : null}
      </div>

      <div className="mt-10 flex-1">
        <WorkspaceNavigation
          items={navigationItems}
          {...(mobile ? { onNavigate: () => setIsMobileMenuOpen(false) } : {})}
        />
      </div>

      <div className="border-t border-white/10 pt-5">
        <NavLink className={({ isActive }) => `mb-2 flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-semibold ${isActive ? "bg-white/10 text-white" : "text-slate-400 hover:bg-white/8 hover:text-white"}`} onClick={mobile ? () => setIsMobileMenuOpen(false) : undefined} to={`${workspacePath}/profile`}>
          <Settings className="size-5" />
          Profile & Settings
        </NavLink>
        <div className="flex items-center gap-3 rounded-xl bg-white/5 p-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-movenet-emerald text-xs font-extrabold text-white">
            {initialsFor(user?.fullName)}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold text-white">{user?.fullName ?? "MoveNet user"}</p>
            <p className="truncate text-xs text-slate-400">{roleLabel}</p>
          </div>
          <button aria-label="Sign out" className="flex size-9 items-center justify-center rounded-lg text-slate-400 hover:bg-white/10 hover:text-white" disabled={isLoggingOut} onClick={() => void handleLogout()} type="button">
            <LogOut className="size-4" />
          </button>
        </div>
      </div>
    </>
  );

  return (
    <div className="min-h-screen bg-movenet-surface">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col bg-movenet-forest p-5 lg:flex">
        <SidebarContent />
      </aside>

      {isMobileMenuOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button aria-label="Close menu overlay" className="absolute inset-0 bg-slate-950/55 backdrop-blur-sm" onClick={() => setIsMobileMenuOpen(false)} type="button" />
          <aside className="relative flex h-full w-80 max-w-[88vw] flex-col bg-movenet-forest p-5 shadow-2xl">
            <SidebarContent mobile />
          </aside>
        </div>
      ) : null}

      <div className="min-h-screen lg:pl-64">
        <header className="sticky top-0 z-30 border-b border-movenet-border bg-white/95 px-4 py-3 backdrop-blur sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button aria-label="Open workspace menu" className="flex size-11 items-center justify-center rounded-xl border border-movenet-border text-movenet-forest lg:hidden" onClick={() => setIsMobileMenuOpen(true)} type="button">
              <Menu className="size-5" />
            </button>

            <label className="relative hidden max-w-xl flex-1 sm:block">
              <span className="sr-only">Search workspace</span>
              <Search className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-movenet-muted" />
              <input className="min-h-11 w-full rounded-xl border bg-movenet-surface pl-11 pr-4 text-sm" disabled placeholder="Search shipments, routes, or shippers…" />
            </label>

            <div className="ml-auto flex items-center gap-2 sm:gap-3">
              <div className="relative">
                <button aria-expanded={isNotificationOpen} aria-label="Notifications" className="relative flex size-11 items-center justify-center rounded-xl border border-movenet-border text-movenet-forest hover:bg-movenet-cloud" onClick={() => setIsNotificationOpen((value) => !value)} type="button">
                  <Bell className="size-5" />
                  <span className="absolute right-2 top-2 size-2 rounded-full bg-movenet-emerald ring-2 ring-white" />
                </button>
                {isNotificationOpen ? (
                  <div className="absolute right-0 top-13 z-50 w-[min(360px,calc(100vw-2rem))] rounded-2xl border border-movenet-border bg-white p-3 shadow-2xl">
                    <div className="flex items-center justify-between px-2 py-2"><h2 className="text-sm font-extrabold text-movenet-text">Notifications</h2><span className="rounded-full bg-movenet-mint px-2 py-1 text-[10px] font-extrabold text-movenet-emerald">Preview</span></div>
                    {["A new bid was received for MN-78456.", "Truck UK07TA4821 is eligible for a new load.", "Your profile verification is still pending."].map((notification, index) => <div className="mt-1 flex gap-3 rounded-xl p-3 hover:bg-movenet-surface" key={notification}><span className={`mt-1 size-2 shrink-0 rounded-full ${index === 2 ? "bg-amber-500" : "bg-movenet-emerald"}`} /><div><p className="text-xs font-semibold leading-5 text-movenet-text">{notification}</p><p className="mt-1 text-[10px] text-movenet-muted">Frontend mock notification</p></div></div>)}
                  </div>
                ) : null}
              </div>
              <div className="hidden items-center gap-3 border-l border-movenet-border pl-3 md:flex">
                <span className="flex size-10 items-center justify-center rounded-full bg-movenet-mint text-xs font-extrabold text-movenet-emerald">{initialsFor(user?.fullName)}</span>
                <div>
                  <p className="text-sm font-extrabold text-movenet-text">{user?.fullName ?? "MoveNet user"}</p>
                  <p className="text-xs text-movenet-muted">{roleLabel}</p>
                </div>
              </div>
              {isShipperWorkspace ? (
                <Link className="hidden min-h-11 items-center gap-2 rounded-xl bg-movenet-emerald px-4 text-sm font-extrabold text-white shadow-sm hover:bg-[#d94a17] sm:flex" to={`${workspacePath}/create-shipment`}>
                  <Plus className="size-4" />
                  Create shipment
                </Link>
              ) : (
                <Link className="hidden min-h-11 items-center gap-2 rounded-xl bg-movenet-emerald px-4 text-sm font-extrabold text-white hover:bg-[#d94a17] sm:flex" to={`${workspacePath}/fleet`}><Plus className="size-4" />Manage fleet</Link>
              )}
            </div>
          </div>
        </header>

        <main className="px-4 py-7 sm:px-6 lg:px-8 lg:py-9">
          <div className="mx-auto max-w-7xl">
            <div className="mb-7">
              <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-movenet-emerald">{roleLabel}</p>
              <h1 className="mt-2 text-3xl font-extrabold tracking-[-0.04em] text-movenet-forest">{title}</h1>
            </div>

            {logoutMessage ? (
              <p aria-live="assertive" className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">{logoutMessage}</p>
            ) : null}
            {children}
          </div>
        </main>
      </div>
    </div>
  );
};
