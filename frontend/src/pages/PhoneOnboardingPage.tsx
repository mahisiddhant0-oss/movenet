import { ArrowLeft, ArrowRight, CheckCircle2, Phone, ShieldCheck } from "lucide-react";
import { type FormEvent, useMemo, useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router";

import { useAuth } from "../app/providers/AuthProvider";
import { AuthScaffold } from "../components/auth/AuthScaffold";
import { dashboardPathForRole } from "../features/auth/types";

type OnboardingLocationState = { phone?: string };

export const PhoneOnboardingPage = () => {
  const { isSessionLoading, user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [code, setCode] = useState("");
  const [isComplete, setIsComplete] = useState(false);
  const phone = (location.state as OnboardingLocationState | null)?.phone ?? "your phone";
  const maskedPhone = useMemo(() => {
    const digits = phone.replace(/\D/g, "");
    return digits.length >= 4 ? `••••••${digits.slice(-4)}` : phone;
  }, [phone]);

  if (!isSessionLoading && !user) {
    return <Navigate replace to="/login" />;
  }

  const handleVerification = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (code.length !== 6) return;
    setIsComplete(true);
  };

  const goToWorkspace = () => {
    if (user) navigate(dashboardPathForRole(user.role), { replace: true });
  };

  return (
    <AuthScaffold>
      <div className="rounded-2xl border border-movenet-border bg-white p-7 shadow-[0_24px_70px_rgba(16,24,39,0.10)] sm:p-10">
        <div className="mx-auto max-w-lg text-center">
          <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-movenet-mint text-movenet-emerald">
            {isComplete ? <CheckCircle2 className="size-7" /> : <Phone className="size-7" />}
          </span>
          <p className="mt-5 text-xs font-extrabold uppercase tracking-[0.16em] text-movenet-emerald">
            Account setup · final step
          </p>
          <h1 className="mt-3 text-3xl font-extrabold tracking-[-0.04em] text-movenet-forest">
            {isComplete ? "Phone preview verified" : "Verify your phone number"}
          </h1>
          <p className="mt-3 text-sm leading-6 text-movenet-muted">
            {isComplete
              ? "The frontend verification flow is complete. Server-side OTP validation will be connected during backend integration."
              : `Enter the six-digit verification code for ${maskedPhone}. No SMS is sent during the frontend-only phase.`}
          </p>
        </div>

        {isComplete ? (
          <div className="mt-8">
            <div className="rounded-xl border border-green-200 bg-green-50 p-4 text-sm leading-6 text-green-900">
              <div className="flex items-start gap-3">
                <ShieldCheck className="mt-0.5 size-5 shrink-0" />
                <p>
                  Your UI onboarding is complete. The actual verified-phone flag will only be trusted after a backend OTP provider is implemented.
                </p>
              </div>
            </div>
            <button className="mt-6 flex min-h-13 w-full items-center justify-center gap-2 rounded-xl bg-movenet-emerald px-5 text-sm font-extrabold text-white hover:bg-[#d94a17]" onClick={goToWorkspace} type="button">
              Continue to workspace
              <ArrowRight className="size-4" />
            </button>
          </div>
        ) : (
          <form className="mt-8" onSubmit={handleVerification}>
            <label className="mb-2 block text-sm font-bold text-movenet-text" htmlFor="verificationCode">
              Six-digit code
            </label>
            <input
              autoComplete="one-time-code"
              className="min-h-14 w-full rounded-xl border bg-white px-4 text-center text-2xl font-extrabold tracking-[0.45em] text-movenet-forest focus:border-movenet-emerald focus:outline-none"
              id="verificationCode"
              inputMode="numeric"
              maxLength={6}
              onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
              placeholder="000000"
              required
              value={code}
            />
            <p className="mt-3 text-xs leading-5 text-movenet-muted">
              Fragment 1 preview: enter any six digits to inspect the completed state.
            </p>
            <button className="mt-6 flex min-h-13 w-full items-center justify-center gap-2 rounded-xl bg-movenet-emerald px-5 text-sm font-extrabold text-white hover:bg-[#d94a17] disabled:opacity-50" disabled={code.length !== 6} type="submit">
              Verify and continue
              <ArrowRight className="size-4" />
            </button>
            <button className="mt-3 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl text-sm font-bold text-movenet-muted hover:bg-movenet-cloud hover:text-movenet-forest" onClick={goToWorkspace} type="button">
              <ArrowLeft className="size-4" />
              Skip preview for now
            </button>
          </form>
        )}
      </div>
    </AuthScaffold>
  );
};
