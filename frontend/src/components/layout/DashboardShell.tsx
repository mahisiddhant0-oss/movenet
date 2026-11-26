import {
  Bell,
  LogOut,
  Menu,
  Route,
  X,
  type LucideIcon
} from "lucide-react";
import { type ReactNode, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router";

import { useAuth } from "../../app/providers/AuthProvider";
import { getApiErrorMessage } from "../../lib/api";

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
  return (
    <nav aria-label="Dashboard workspace previews" className="space-y-2">
      <p className="movenet-label px-3 pb-2">
        Workspace previews
      </p>

      {items.map(({ icon: Icon, label, to }) => (
        <NavLink
          className={({ isActive }) =>
            [
              "flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold motion-safe:transition active:translate-y-px focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-movenet-emerald",
              isActive
                ? "bg-movenet-mint text-movenet-forest"
                : "text-movenet-muted hover:bg-movenet-cloud hover:text-movenet-forest"
            ].join(" ")
          }
          key={to}
          onClick={onNavigate}
          to={to}
        >
          <Icon aria-hidden="true" className="size-5" />
          {label}
        </NavLink>
      ))}
    </nav>
  );
};

export const DashboardShell = ({
  children,
  navigationItems,
  roleLabel,
  title
}: DashboardShellProps) => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [logoutMessage, setLogoutMessage] = useState<string | null>(null);
  const { logout, user } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async (): Promise<void> => {
    setLogoutMessage(null);
    setIsLoggingOut(true);

    try {
      await logout();
      navigate("/login", { replace: true });
    } catch (error) {
      setLogoutMessage(
        getApiErrorMessage(
          error,
          "We could not sign you out. Please try again."
        )
      );
    } finally {
      setIsLoggingOut(false);
    }
  };

  return (
    <div className="min-h-screen bg-movenet-surface">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-72 border-r border-movenet-border bg-white p-5 lg:flex lg:flex-col">
        <Link className="flex items-center gap-3 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-movenet-emerald" to="/">
          <span className="flex size-10 items-center justify-center rounded-xl bg-movenet-forest text-white shadow-sm">
            <Route aria-hidden="true" className="size-5" />
          </span>
          <span>
            <span className="block text-base font-bold tracking-tight text-movenet-forest">
              MoveNet
            </span>
            <span className="block text-xs font-medium text-movenet-muted">
              Product workspace
            </span>
          </span>
        </Link>

        <div className="mt-10 flex-1">
          <WorkspaceNavigation items={navigationItems} />
        </div>

        <div className="rounded-2xl border border-movenet-border bg-movenet-surface p-4">
          <p className="movenet-label text-movenet-emerald">Stage 4, marketplace data</p>
          <p className="mt-2 text-sm leading-6 text-movenet-muted">
            Your workspace reads only the resources authorized for your account.
          </p>
        </div>
      </aside>

      {isMobileMenuOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            aria-label="Close dashboard menu"
            className="absolute inset-0 bg-movenet-forest/30"
            onClick={() => setIsMobileMenuOpen(false)}
            type="button"
          />

          <aside className="relative flex h-full w-80 max-w-[85vw] flex-col bg-white p-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <Link
                className="flex items-center gap-3 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-movenet-emerald"
                onClick={() => setIsMobileMenuOpen(false)}
                to="/"
              >
                <span className="flex size-10 items-center justify-center rounded-xl bg-movenet-forest text-white shadow-sm">
                  <Route aria-hidden="true" className="size-5" />
                </span>
                <span className="text-base font-bold tracking-tight text-movenet-forest">
                  MoveNet
                </span>
              </Link>

              <button
                aria-label="Close dashboard menu"
                className="inline-flex size-10 items-center justify-center rounded-xl border border-movenet-border text-movenet-forest transition hover:bg-movenet-mint"
                onClick={() => setIsMobileMenuOpen(false)}
                type="button"
              >
                <X aria-hidden="true" className="size-5" />
              </button>
            </div>

            <div className="mt-10">
              <WorkspaceNavigation
                items={navigationItems}
                onNavigate={() => setIsMobileMenuOpen(false)}
              />
            </div>
          </aside>
        </div>
      ) : null}

      <div className="min-h-screen lg:pl-72">
        <header className="sticky top-0 z-30 border-b-2 border-movenet-forest bg-white px-6 py-4 lg:px-10">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <button
                aria-label="Open dashboard menu"
                className="inline-flex size-10 items-center justify-center rounded-xl border border-movenet-border text-movenet-forest transition hover:bg-movenet-mint lg:hidden"
                onClick={() => setIsMobileMenuOpen(true)}
                type="button"
              >
                <Menu aria-hidden="true" className="size-5" />
              </button>

              <div>
                <h1 className="text-lg font-bold tracking-tight text-movenet-text sm:text-xl">
                  {title}
                </h1>
                <p className="movenet-label mt-1 text-movenet-emerald">{roleLabel}</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <span className="hidden rounded-full bg-movenet-mint px-3 py-1.5 text-xs font-bold text-movenet-forest sm:inline-flex">
                {user?.fullName ?? "Secure session"}
              </span>
              <span
                aria-label="Notifications will be available later"
                className="flex size-10 items-center justify-center rounded-xl border border-movenet-border text-movenet-muted"
                title="Notifications will be available later"
              >
                <Bell aria-hidden="true" className="size-5" />
              </span>
              <button
                aria-label="Sign out"
                className="inline-flex items-center gap-2 rounded-xl border border-movenet-border px-3 py-2 text-sm font-semibold text-movenet-forest transition hover:bg-movenet-mint disabled:cursor-not-allowed disabled:opacity-60"
                disabled={isLoggingOut}
                onClick={() => void handleLogout()}
                type="button"
              >
                <LogOut aria-hidden="true" className="size-4" />
                <span className="hidden sm:inline">
                  {isLoggingOut ? "Signing out…" : "Sign out"}
                </span>
              </button>
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-6xl px-6 py-8 lg:px-10 lg:py-10">
          <div className="mb-8 rounded-2xl border border-movenet-border bg-white px-4 py-3 text-sm leading-6 text-movenet-muted">
            <span className="font-bold text-movenet-forest">Secure session:</span>{" "}
            Your account is authenticated. Workspace records are scoped to your
            own role and organization.
          </div>

          {logoutMessage ? (
            <p
              aria-live="assertive"
              className="mb-6 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm leading-6 text-red-800"
              role="alert"
            >
              {logoutMessage}
            </p>
          ) : null}

          {children}
        </main>
      </div>
    </div>
  );
};
