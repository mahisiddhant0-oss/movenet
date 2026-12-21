import { ArrowRight, Box, Eye, EyeOff, Info, Truck } from "lucide-react";
import { type FormEvent, useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router";

import { useAuth } from "../app/providers/AuthProvider";
import { AuthScaffold } from "../components/auth/AuthScaffold";
import { OAuthButtons } from "../components/auth/OAuthButtons";
import { dashboardPathForRole } from "../features/auth/types";
import { getApiErrorMessage } from "../lib/api";

type LoginLocationState = { from?: unknown };

const getPostLoginPath = (
  state: LoginLocationState | null,
  fallbackPath: string
): string => {
  const requestedPath = state?.from;
  if (
    typeof requestedPath === "string" &&
    requestedPath.startsWith("/") &&
    !requestedPath.startsWith("//")
  ) {
    return requestedPath;
  }
  return fallbackPath;
};
export const LoginPage = () => {
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formMessage, setFormMessage] = useState<string | null>(null);
  const { isSessionLoading, login, user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  if (!isSessionLoading && user) {
    return <Navigate replace to={dashboardPathForRole(user.role)} />;
  }

  const showOAuthNotice = (provider: "google" | "microsoft") => {
    const label = provider === "google" ? "Google" : "Microsoft";
    setFormMessage(
      `${label} OAuth is prepared in the interface. The secure backend connection will be added during the authentication integration phase.`
    );
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormMessage(null);
    const form = event.currentTarget;
    const formData = new FormData(form);
    const email = formData.get("email");
    const password = formData.get("password");

    if (typeof email !== "string" || typeof password !== "string") {
      setFormMessage("Please enter your work email and password.");
      return;
    }

    setIsSubmitting(true);
    try {
      const authentication = await login({ email: email.trim(), password });
      form.reset();
      navigate(
        getPostLoginPath(
          location.state as LoginLocationState | null,
          dashboardPathForRole(authentication.user.role)
        ),
        { replace: true }
      );
    } catch (error) {
      setFormMessage(
        getApiErrorMessage(error, "We could not sign you in. Please try again.")
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthScaffold>
      <div className="rounded-2xl border border-movenet-border bg-white p-6 shadow-[0_24px_70px_rgba(16,24,39,0.10)] sm:p-9">
        <div className="text-center">
          <h2 className="text-3xl font-extrabold tracking-[-0.04em] text-movenet-forest sm:text-4xl">
            Welcome to MoveNet
          </h2>
          <p className="mt-2 text-base text-movenet-muted">
            Sign in to post or find freight jobs
          </p>
        </div>

        <div className="mt-7">
          <OAuthButtons onUnavailable={showOAuthNotice} />
        </div>

        <div className="my-6 flex items-center gap-4 text-xs font-semibold text-movenet-muted">
          <span className="h-px flex-1 bg-movenet-border" />
          or continue with your work account
          <span className="h-px flex-1 bg-movenet-border" />
        </div>

        <form className="space-y-4" onSubmit={handleSubmit}>
          <div>
            <label className="mb-2 block text-sm font-bold text-movenet-text" htmlFor="email">
              Official work email
            </label>
            <input
              autoComplete="email"
              className="min-h-13 w-full rounded-xl border bg-white px-4 text-sm text-movenet-text shadow-sm placeholder:text-slate-400 focus:border-movenet-emerald focus:outline-none"
              id="email"
              name="email"
              placeholder="name@company.com"
              required
              type="email"
            />
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between gap-4">
              <label className="block text-sm font-bold text-movenet-text" htmlFor="password">
                Password
              </label>
              <span className="text-xs font-semibold text-movenet-muted">Secure account access</span>
            </div>
            <div className="relative">
              <input
                autoComplete="current-password"
                className="min-h-13 w-full rounded-xl border bg-white px-4 pr-12 text-sm text-movenet-text shadow-sm placeholder:text-slate-400 focus:border-movenet-emerald focus:outline-none"
                id="password"
                name="password"
                placeholder="Enter your password"
                required
                type={isPasswordVisible ? "text" : "password"}
              />
              <button
                aria-label={isPasswordVisible ? "Hide password" : "Show password"}
                className="absolute inset-y-0 right-0 flex w-12 items-center justify-center rounded-r-xl text-movenet-muted hover:text-movenet-forest"
                onClick={() => setIsPasswordVisible((value) => !value)}
                type="button"
              >
                {isPasswordVisible ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
              </button>
            </div>
          </div>

          {formMessage ? (
            <p
              aria-live="polite"
              className="flex items-start gap-2 rounded-xl border border-orange-200 bg-orange-50 px-4 py-3 text-sm leading-6 text-orange-900"
              role="status"
            >
              <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
              {formMessage}
            </p>
          ) : null}

          <button
            className="flex min-h-13 w-full items-center justify-center gap-2 rounded-xl bg-movenet-emerald px-5 text-sm font-extrabold text-white shadow-[0_10px_24px_rgba(241,90,36,0.22)] hover:bg-[#d94a17] disabled:opacity-60"
            disabled={isSessionLoading || isSubmitting}
            type="submit"
          >
            {isSubmitting ? "Signing in…" : "Continue"}
            <ArrowRight aria-hidden="true" className="size-4" />
          </button>
        </form>

        <div className="my-7 h-px bg-movenet-border" />
        <div className="flex items-end justify-between gap-4">
          <div>
            <h3 className="text-lg font-extrabold text-movenet-forest">New to MoveNet?</h3>
            <p className="mt-1 text-sm text-movenet-muted">Choose how you will use the platform.</p>
          </div>
          <Link className="text-sm font-bold text-movenet-emerald hover:text-[#d94a17]" to="/register">
            Create account
          </Link>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <Link className="rounded-xl border border-movenet-border bg-white p-4 hover:border-movenet-emerald hover:bg-movenet-mint" state={{ role: "shipper" }} to="/register">
            <Box aria-hidden="true" className="size-5 text-movenet-emerald" />
            <span className="mt-3 block text-sm font-extrabold text-movenet-text">I’m a Shipper</span>
            <span className="mt-1 block text-xs text-movenet-muted">I need to move goods</span>
          </Link>
          <Link className="rounded-xl border border-movenet-border bg-white p-4 hover:border-movenet-emerald hover:bg-movenet-mint" state={{ role: "agency" }} to="/register">
            <Truck aria-hidden="true" className="size-5 text-movenet-emerald" />
            <span className="mt-3 block text-sm font-extrabold text-movenet-text">I’m a Carrier</span>
            <span className="mt-1 block text-xs text-movenet-muted">I transport loads</span>
          </Link>
        </div>
      </div>
    </AuthScaffold>
  );
};

