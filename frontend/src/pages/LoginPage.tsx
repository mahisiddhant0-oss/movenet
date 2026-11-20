import {
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Route,
  ShieldCheck
} from "lucide-react";
import { type FormEvent, useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router";

import { useAuth } from "../app/providers/AuthProvider";
import { MarketingHeader } from "../components/layout/MarketingHeader";
import { Button } from "../components/ui/Button";
import { getApiErrorMessage } from "../lib/api";
import { dashboardPathForRole } from "../features/auth/types";

type LoginLocationState = {
  from?: unknown;
};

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

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormMessage(null);

    const form = event.currentTarget;
    const formData = new FormData(form);
    const email = formData.get("email");
    const password = formData.get("password");

    if (typeof email !== "string" || typeof password !== "string") {
      setFormMessage("Please enter your email address and password.");
      return;
    }

    setIsSubmitting(true);

    try {
      const authentication = await login({
        email: email.trim(),
        password
      });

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
        getApiErrorMessage(
          error,
          "We could not sign you in. Please try again."
        )
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-movenet-surface">
      <MarketingHeader />

      <main className="mx-auto grid min-h-[calc(100vh-73px)] max-w-7xl lg:grid-cols-[0.9fr_1.1fr]">
        <aside className="relative hidden overflow-hidden bg-movenet-forest px-12 py-16 text-white lg:flex lg:flex-col lg:justify-between">
          <div
            aria-hidden="true"
            className="absolute -right-24 top-10 size-72 rounded-full bg-movenet-emerald/40 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="absolute -bottom-28 -left-20 size-80 rounded-full bg-movenet-mint/15 blur-3xl"
          />

          <div className="relative">
            <span className="flex size-12 items-center justify-center rounded-2xl bg-white/10 text-movenet-mint">
              <Route aria-hidden="true" className="size-6" />
            </span>

            <p className="mt-10 text-sm font-bold tracking-[0.14em] text-movenet-mint uppercase">
              Welcome back
            </p>

            <h1 className="mt-4 max-w-md text-5xl font-bold tracking-tight">
              Better movement begins with clearer decisions.
            </h1>

            <p className="mt-6 max-w-md text-base leading-7 text-movenet-mint/85">
              MoveNet is being designed to make return-trip logistics more
              visible, explainable, and useful for shippers and transport
              agencies.
            </p>
          </div>

          <div className="relative space-y-4">
            <div className="flex items-start gap-3">
              <CheckCircle2
                aria-hidden="true"
                className="mt-0.5 size-5 shrink-0 text-movenet-mint"
              />
              <p className="text-sm text-movenet-mint/90">
                Purpose-built for logistics workflows.
              </p>
            </div>

            <div className="flex items-start gap-3">
              <ShieldCheck
                aria-hidden="true"
                className="mt-0.5 size-5 shrink-0 text-movenet-mint"
              />
              <p className="text-sm text-movenet-mint/90">
                Secure authentication protects every session.
              </p>
            </div>
          </div>
        </aside>

        <section className="flex items-center px-6 py-12 sm:px-10 lg:px-16">
          <div className="mx-auto w-full max-w-md">
            <p className="text-sm font-bold tracking-[0.14em] text-movenet-emerald uppercase">
              Sign in
            </p>

            <h2 className="mt-3 text-3xl font-bold tracking-tight text-movenet-text">
              Continue to MoveNet
            </h2>

            <p className="mt-3 text-sm leading-6 text-movenet-muted">
              Sign in with the work email and password you used to create your
              MoveNet account.
            </p>

            <form className="mt-9 space-y-5" onSubmit={handleSubmit}>
              <div>
                <label
                  className="mb-2 block text-sm font-semibold text-movenet-text"
                  htmlFor="email"
                >
                  Work email
                </label>
                <input
                  autoComplete="email"
                  className="w-full rounded-xl border border-movenet-border bg-white px-4 py-3 text-sm text-movenet-text shadow-sm transition placeholder:text-movenet-muted/70 focus:border-movenet-emerald focus:outline-none"
                  id="email"
                  name="email"
                  placeholder="you@company.com"
                  required
                  type="email"
                />
              </div>

              <div>
                <label
                  className="mb-2 block text-sm font-semibold text-movenet-text"
                  htmlFor="password"
                >
                  Password
                </label>

                <div className="relative">
                  <input
                    autoComplete="current-password"
                    className="w-full rounded-xl border border-movenet-border bg-white px-4 py-3 pr-12 text-sm text-movenet-text shadow-sm transition placeholder:text-movenet-muted/70 focus:border-movenet-emerald focus:outline-none"
                    id="password"
                    name="password"
                    placeholder="Enter your password"
                    required
                    type={isPasswordVisible ? "text" : "password"}
                  />

                  <button
                    aria-label={
                      isPasswordVisible ? "Hide password" : "Show password"
                    }
                    className="absolute inset-y-0 right-0 flex w-12 items-center justify-center rounded-r-xl text-movenet-muted transition hover:text-movenet-forest"
                    onClick={() =>
                      setIsPasswordVisible((currentValue) => !currentValue)
                    }
                    type="button"
                  >
                    {isPasswordVisible ? (
                      <EyeOff aria-hidden="true" className="size-5" />
                    ) : (
                      <Eye aria-hidden="true" className="size-5" />
                    )}
                  </button>
                </div>
              </div>

              {formMessage ? (
                <p
                  aria-live="assertive"
                  className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm leading-6 text-red-800"
                  role="alert"
                >
                  {formMessage}
                </p>
              ) : null}

              <Button
                className="w-full"
                disabled={isSessionLoading || isSubmitting}
                type="submit"
              >
                {isSubmitting ? "Signing in…" : "Sign in to MoveNet"}
                <ArrowRight aria-hidden="true" className="size-4" />
              </Button>
            </form>

            <p className="mt-7 text-center text-sm text-movenet-muted">
              New to MoveNet?{" "}
              <Link
                className="font-bold text-movenet-emerald transition hover:text-movenet-forest"
                to="/register"
              >
                Create an account
              </Link>
            </p>

            <p className="mt-8 rounded-xl bg-white px-4 py-3 text-center text-xs leading-5 text-movenet-muted shadow-sm">
              Passwords are protected with Argon2id. Your session uses a
              short-lived access token and a secure HttpOnly refresh cookie.
            </p>
          </div>
        </section>
      </main>
    </div>
  );
};
