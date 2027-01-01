import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";

import { useAuth } from "../app/providers/AuthProvider";
import { dashboardPathForRole } from "../features/auth/types";

export const OAuthCallbackPage = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { restoreAuthentication } = useAuth();
  const [callbackError, setCallbackError] = useState<string | null>(
    searchParams.get("error")
  );

  useEffect(() => {
    if (callbackError) return;

    let isMounted = true;

    const restoreOAuthSession = async (): Promise<void> => {
      try {
        const authentication = await restoreAuthentication();

        if (isMounted) {
          navigate(dashboardPathForRole(authentication.user.role), {
            replace: true
          });
        }
      } catch {
        if (isMounted) {
          setCallbackError("oauth_session_restore_failed");
        }
      }
    };

    void restoreOAuthSession();

    return () => {
      isMounted = false;
    };
  }, [callbackError, navigate, restoreAuthentication]);

  if (callbackError) {
    return <main className="flex min-h-screen items-center justify-center bg-movenet-surface p-6"><section className="max-w-md rounded-2xl border border-red-200 bg-white p-8 text-center shadow-sm"><h1 className="text-2xl font-extrabold text-movenet-forest">Sign-in failed</h1><p className="mt-3 text-sm leading-6 text-movenet-muted">We could not complete sign-in. Please try again, or use your email and password.</p><Link className="mt-6 inline-flex min-h-11 items-center rounded-xl bg-movenet-emerald px-4 text-sm font-extrabold text-white" to="/login">Back to sign in</Link></section></main>;
  }

  return <main className="flex min-h-screen items-center justify-center bg-movenet-surface p-6"><p className="rounded-2xl border border-movenet-border bg-white px-5 py-4 text-sm font-semibold text-movenet-forest shadow-sm">Completing secure sign-in…</p></main>;
};
