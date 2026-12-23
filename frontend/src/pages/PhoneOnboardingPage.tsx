import { ArrowRight, CheckCircle2, Mail, RefreshCw, ShieldCheck } from "lucide-react";
import { type FormEvent, useEffect, useState } from "react";
import { Navigate } from "react-router";

import { useAuth } from "../app/providers/AuthProvider";
import { AuthScaffold } from "../components/auth/AuthScaffold";
import { requestEmailVerification, verifyEmailVerification } from "../features/auth/authApi";
import { dashboardPathForRole } from "../features/auth/types";
import { getApiErrorMessage } from "../lib/api";

export const PhoneOnboardingPage = () => {
  const { accessToken, isSessionLoading, user } = useAuth();
  const [code, setCode] = useState("");
  const [cooldown, setCooldown] = useState(0);
  const [isSending, setIsSending] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [isComplete, setIsComplete] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setInterval(() => setCooldown((value) => Math.max(0, value - 1)), 1_000);
    return () => window.clearInterval(timer);
  }, [cooldown]);

  if (!isSessionLoading && !user) return <Navigate replace to="/login" />;
  if (user?.emailVerified) return <Navigate replace to={dashboardPathForRole(user.role)} />;

  const requestCode = async () => {
    if (!accessToken || isSending || cooldown > 0) return;
    setMessage(null);
    setIsSending(true);
    try {
      const result = await requestEmailVerification(accessToken);
      setCooldown(result.cooldownSeconds);
      setMessage("A six-digit verification code was sent to your email address.");
    } catch (error) {
      setMessage(getApiErrorMessage(error, "We could not send a verification code. Please try again."));
    } finally {
      setIsSending(false);
    }
  };

  const verifyCode = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!accessToken || code.length !== 6 || isVerifying) return;
    setMessage(null);
    setIsVerifying(true);
    try {
      await verifyEmailVerification(accessToken, code);
      setIsComplete(true);
    } catch (error) {
      setMessage(getApiErrorMessage(error, "We could not verify that code. Please try again."));
    } finally {
      setIsVerifying(false);
    }
  };

  const goToWorkspace = () => {
    if (user) window.location.assign(dashboardPathForRole(user.role));
  };

  return <AuthScaffold><div className="rounded-2xl border border-movenet-border bg-white p-7 shadow-[0_24px_70px_rgba(16,24,39,0.10)] sm:p-10"><div className="mx-auto max-w-lg text-center"><span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-movenet-mint text-movenet-emerald">{isComplete ? <CheckCircle2 className="size-7" /> : <Mail className="size-7" />}</span><p className="mt-5 text-xs font-extrabold uppercase tracking-[0.16em] text-movenet-emerald">Account setup · final step</p><h1 className="mt-3 text-3xl font-extrabold tracking-[-0.04em] text-movenet-forest">{isComplete ? "Email verified" : "Verify your email address"}</h1><p className="mt-3 text-sm leading-6 text-movenet-muted">{isComplete ? "Your MoveNet account email has been verified successfully." : <>We’ll send a six-digit code to <strong>{user?.email}</strong>. The code expires in 10 minutes.</>}</p></div>{message ? <p className="mt-6 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm leading-6 text-blue-900" role="status">{message}</p> : null}{isComplete ? <div className="mt-8"><div className="rounded-xl border border-green-200 bg-green-50 p-4 text-sm leading-6 text-green-900"><div className="flex items-start gap-3"><ShieldCheck className="mt-0.5 size-5 shrink-0" /><p>Your email is verified. You can now use your MoveNet workspace.</p></div></div><button className="mt-6 flex min-h-13 w-full items-center justify-center gap-2 rounded-xl bg-movenet-emerald px-5 text-sm font-extrabold text-white hover:bg-[#d94a17]" onClick={goToWorkspace} type="button">Continue to workspace <ArrowRight className="size-4" /></button></div> : <form className="mt-8" onSubmit={verifyCode}><button className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-movenet-border text-sm font-extrabold text-movenet-forest hover:bg-movenet-cloud disabled:opacity-50" disabled={isSending || cooldown > 0} onClick={requestCode} type="button">{isSending ? <RefreshCw className="size-4 animate-spin" /> : <Mail className="size-4" />}{cooldown > 0 ? `Resend available in ${cooldown}s` : "Send verification code"}</button><label className="mb-2 mt-6 block text-sm font-bold text-movenet-text" htmlFor="verificationCode">Six-digit code</label><input autoComplete="one-time-code" className="min-h-14 w-full rounded-xl border bg-white px-4 text-center text-2xl font-extrabold tracking-[0.45em] text-movenet-forest focus:border-movenet-emerald focus:outline-none" id="verificationCode" inputMode="numeric" maxLength={6} onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))} placeholder="000000" required value={code} /><p className="mt-3 text-xs leading-5 text-movenet-muted">You can request another code after 90 seconds. Five incorrect attempts require a new code.</p><button className="mt-6 flex min-h-13 w-full items-center justify-center gap-2 rounded-xl bg-movenet-emerald px-5 text-sm font-extrabold text-white hover:bg-[#d94a17] disabled:opacity-50" disabled={code.length !== 6 || isVerifying} type="submit">{isVerifying ? <RefreshCw className="size-4 animate-spin" /> : null}Verify and continue <ArrowRight className="size-4" /></button></form>}</div></AuthScaffold>;
};
