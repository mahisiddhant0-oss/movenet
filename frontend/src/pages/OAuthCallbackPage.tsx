import { useEffect } from "react";
import { Link, useSearchParams } from "react-router";

export const OAuthCallbackPage = () => {
  const [searchParams] = useSearchParams();
  const hasError = Boolean(searchParams.get("error"));

  useEffect(() => {
    if (!hasError) window.location.replace("/dashboard/shipper");
  }, [hasError]);

  if (hasError) {
    return <main className="flex min-h-screen items-center justify-center bg-movenet-surface p-6"><section className="max-w-md rounded-2xl border border-red-200 bg-white p-8 text-center shadow-sm"><h1 className="text-2xl font-extrabold text-movenet-forest">Sign-in failed</h1><p className="mt-3 text-sm leading-6 text-movenet-muted">We could not complete sign-in. Please try again, or use your email and password.</p><Link className="mt-6 inline-flex min-h-11 items-center rounded-xl bg-movenet-emerald px-4 text-sm font-extrabold text-white" to="/login">Back to sign in</Link></section></main>;
  }

  return <main className="flex min-h-screen items-center justify-center bg-movenet-surface p-6"><p className="rounded-2xl border border-movenet-border bg-white px-5 py-4 text-sm font-semibold text-movenet-forest shadow-sm">Completing secure sign-in…</p></main>;
};
