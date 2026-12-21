import { ArrowRight, Box, Eye, EyeOff, Info, Truck } from "lucide-react";
import { type FormEvent, useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router";

import { useAuth } from "../app/providers/AuthProvider";
import { AuthScaffold } from "../components/auth/AuthScaffold";
import { OAuthButtons } from "../components/auth/OAuthButtons";
import { dashboardPathForRole, type AccountRole } from "../features/auth/types";
import { getApiErrorMessage } from "../lib/api";

type RegistrationLocationState = { role?: AccountRole };

export const RegistrationPage = () => {
  const location = useLocation();
  const preferredRole = (location.state as RegistrationLocationState | null)?.role;
  const [accountType, setAccountType] = useState<AccountRole>(preferredRole ?? "shipper");
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formMessage, setFormMessage] = useState<string | null>(null);
  const { isSessionLoading, register, user } = useAuth();
  const navigate = useNavigate();

  if (!isSessionLoading && user) {
    return <Navigate replace to={dashboardPathForRole(user.role)} />;
  }

  const showOAuthNotice = (provider: "google" | "microsoft") => {
    const label = provider === "google" ? "Google" : "Microsoft";
    setFormMessage(
      `${label} OAuth is shown as part of Fragment 1. Account linking will be connected when its backend flow is implemented.`
    );
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormMessage(null);

    const form = event.currentTarget;
    const formData = new FormData(form);
    const fullName = formData.get("fullName");
    const email = formData.get("email");
    const phone = formData.get("phone");
    const password = formData.get("password");
    const confirmPassword = formData.get("confirmPassword");

    if (
      typeof fullName !== "string" ||
      typeof email !== "string" ||
      typeof phone !== "string" ||
      typeof password !== "string" ||
      typeof confirmPassword !== "string"
    ) {
      setFormMessage("Please complete every required field.");
      return;
    }

    if (password !== confirmPassword) {
      setFormMessage("The passwords do not match. Please correct them before continuing.");
      return;
    }

    setIsSubmitting(true);
    try {
      await register({
        email: email.trim(),
        fullName: fullName.trim(),
        password,
        role: accountType
      });
      navigate("/onboarding/phone", {
        replace: true,
        state: { phone: phone.trim() }
      });
    } catch (error) {
      setFormMessage(
        getApiErrorMessage(error, "We could not create your account. Please try again.")
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthScaffold>
      <div className="rounded-2xl border border-movenet-border bg-white p-6 shadow-[0_24px_70px_rgba(16,24,39,0.10)] sm:p-9">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h2 className="text-3xl font-extrabold tracking-[-0.04em] text-movenet-forest">
              Create your MoveNet account
            </h2>
            <p className="mt-2 text-sm text-movenet-muted">
              Join as a shipper or carrier and complete verification.
            </p>
          </div>
          <Link className="text-sm font-bold text-movenet-emerald" to="/login">
            Sign in
          </Link>
        </div>

        <div className="mt-7">
          <OAuthButtons onUnavailable={showOAuthNotice} />
        </div>

        <div className="my-6 flex items-center gap-4 text-xs font-semibold text-movenet-muted">
          <span className="h-px flex-1 bg-movenet-border" />
          or create with work email
          <span className="h-px flex-1 bg-movenet-border" />
        </div>

        <form className="space-y-5" onSubmit={handleSubmit}>
          <fieldset>
            <legend className="mb-3 text-sm font-bold text-movenet-text">
              How will you use MoveNet?
            </legend>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className={`cursor-pointer rounded-xl border p-4 ${accountType === "shipper" ? "border-movenet-emerald bg-movenet-mint ring-1 ring-movenet-emerald" : "border-movenet-border hover:border-slate-400"}`}>
                <input className="sr-only" checked={accountType === "shipper"} name="accountType" onChange={() => setAccountType("shipper")} type="radio" />
                <Box aria-hidden="true" className="size-5 text-movenet-emerald" />
                <span className="mt-3 block text-sm font-extrabold text-movenet-text">I’m a Shipper</span>
                <span className="mt-1 block text-xs text-movenet-muted">I need to move goods</span>
              </label>
              <label className={`cursor-pointer rounded-xl border p-4 ${accountType === "agency" ? "border-movenet-emerald bg-movenet-mint ring-1 ring-movenet-emerald" : "border-movenet-border hover:border-slate-400"}`}>
                <input className="sr-only" checked={accountType === "agency"} name="accountType" onChange={() => setAccountType("agency")} type="radio" />
                <Truck aria-hidden="true" className="size-5 text-movenet-emerald" />
                <span className="mt-3 block text-sm font-extrabold text-movenet-text">I’m a Carrier</span>
                <span className="mt-1 block text-xs text-movenet-muted">I transport loads</span>
              </label>
            </div>
          </fieldset>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-bold text-movenet-text" htmlFor="fullName">Full name</label>
              <input autoComplete="name" className="min-h-12 w-full rounded-xl border bg-white px-4 text-sm focus:border-movenet-emerald focus:outline-none" id="fullName" name="fullName" placeholder="Aman Singh" required />
            </div>
            <div>
              <label className="mb-2 block text-sm font-bold text-movenet-text" htmlFor="phone">Official phone number</label>
              <input autoComplete="tel" className="min-h-12 w-full rounded-xl border bg-white px-4 text-sm focus:border-movenet-emerald focus:outline-none" id="phone" name="phone" placeholder="+91 98765 43210" required type="tel" />
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm font-bold text-movenet-text" htmlFor="email">Official work email</label>
            <input autoComplete="email" className="min-h-12 w-full rounded-xl border bg-white px-4 text-sm focus:border-movenet-emerald focus:outline-none" id="email" name="email" placeholder="name@company.com" required type="email" />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-bold text-movenet-text" htmlFor="password">Password</label>
              <div className="relative">
                <input autoComplete="new-password" className="min-h-12 w-full rounded-xl border bg-white px-4 pr-11 text-sm focus:border-movenet-emerald focus:outline-none" id="password" minLength={10} name="password" placeholder="Minimum 10 characters" required type={isPasswordVisible ? "text" : "password"} />
                <button aria-label={isPasswordVisible ? "Hide password" : "Show password"} className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-movenet-muted" onClick={() => setIsPasswordVisible((value) => !value)} type="button">
                  {isPasswordVisible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
            </div>
            <div>
              <label className="mb-2 block text-sm font-bold text-movenet-text" htmlFor="confirmPassword">Confirm password</label>
              <input autoComplete="new-password" className="min-h-12 w-full rounded-xl border bg-white px-4 text-sm focus:border-movenet-emerald focus:outline-none" id="confirmPassword" minLength={10} name="confirmPassword" placeholder="Repeat password" required type={isPasswordVisible ? "text" : "password"} />
            </div>
          </div>

          {formMessage ? (
            <p aria-live="polite" className="flex items-start gap-2 rounded-xl border border-orange-200 bg-orange-50 px-4 py-3 text-sm leading-6 text-orange-900" role="status">
              <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
              {formMessage}
            </p>
          ) : null}

          <button className="flex min-h-13 w-full items-center justify-center gap-2 rounded-xl bg-movenet-emerald px-5 text-sm font-extrabold text-white shadow-[0_10px_24px_rgba(241,90,36,0.22)] hover:bg-[#d94a17] disabled:opacity-60" disabled={isSessionLoading || isSubmitting} type="submit">
            {isSubmitting ? "Creating account…" : "Create account and verify phone"}
            <ArrowRight aria-hidden="true" className="size-4" />
          </button>
        </form>

        <p className="mt-5 text-center text-xs leading-5 text-movenet-muted">
          By continuing, you agree to MoveNet’s Terms of Service and Privacy Policy.
        </p>
      </div>
    </AuthScaffold>
  );
};
