import { Navigate, Outlet, useLocation } from "react-router";

import { useAuth } from "../../app/providers/AuthProvider";
import {
  dashboardPathForRole,
  type AuthRole
} from "./types";

type ProtectedRouteProps = {
  allowedRoles?: AuthRole[];
};

export const ProtectedRoute = ({ allowedRoles }: ProtectedRouteProps) => {
  const { isSessionLoading, user } = useAuth();
  const location = useLocation();

  if (isSessionLoading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-movenet-surface px-6">
        <p className="rounded-2xl border border-movenet-border bg-white px-5 py-4 text-sm font-semibold text-movenet-forest shadow-sm">
          Restoring your secure session…
        </p>
      </main>
    );
  }

  if (!user) {
    const intendedPath = `${location.pathname}${location.search}${location.hash}`;

    return <Navigate replace state={{ from: intendedPath }} to="/login" />;
  }

  if (!user.emailVerified && location.pathname !== "/onboarding/email") {
    return <Navigate replace to="/onboarding/email" />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate replace to={dashboardPathForRole(user.role)} />;
  }

  return <Outlet />;
};
