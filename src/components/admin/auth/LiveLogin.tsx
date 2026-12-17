"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import AuthCard, { inputClass, labelClass, primaryButton, secondaryButton } from "./AuthCard";
import Turnstile from "@/components/admin/Turnstile";
import { adminToast, beginRouteTransition } from "@/lib/adminToast";
import {
  ApiError,
  TURNSTILE_SITE_KEY,
  backupSignIn,
  getAccount,
  usePasskeysSupported,
  sendLoginCode,
  signInWithPasskey,
} from "@/lib/adminApi";

type View = "passkey" | "email" | "code";

function message(err: unknown) {
  return err instanceof Error ? err.message : "Something went wrong. Try again.";
}

export default function LiveLogin() {
  const router = useRouter();
  const [view, setView] = useState<View>("passkey");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [email, setEmail] = useState("");
  const [captcha, setCaptcha] = useState("");
  const [captchaRound, setCaptchaRound] = useState(0);
  const [otp, setOtp] = useState("");
  const [recovery, setRecovery] = useState("");
  const supported = usePasskeysSupported();

  // Already signed in? Skip the form.
  useEffect(() => {
    getAccount()
      .then((acc) => acc && router.replace(acc.setupComplete ? "/admin" : "/admin/setup"))
      .catch(() => {});
  }, [router]);

  const finish = async () => {
    const acc = await getAccount();
    beginRouteTransition();
    adminToast.success("Signed in", "Welcome back to Saanj Host Desk.");
    router.replace(acc && !acc.setupComplete ? "/admin/setup" : "/admin");
  };

  const passkeySignIn = async () => {
    setBusy(true);
    setError("");
    try {
      await signInWithPasskey();
      await finish();
    } catch (err) {
      setError(message(err));
      setBusy(false);
    }
  };

  const sendCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await sendLoginCode(email, captcha);
      setView("code");
      const msg = "If that email belongs to the owner, a 6-digit code is on its way. It works for 10 minutes.";
      setNotice(msg);
      adminToast.info("Login code sent", "Check your email inbox (valid for 10 minutes).");
    } catch (err) {
      setError(err instanceof ApiError && err.status === 429 ? "Too many codes asked for. Wait a few minutes." : message(err));
    } finally {
      // Each security check token works once.
      setCaptcha("");
      setCaptchaRound((n) => n + 1);
      setBusy(false);
    }
  };

  const verify = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const out = await backupSignIn(email, otp, recovery);
      beginRouteTransition();
      if (out.firstSetup) {
        adminToast.success("Verified", "Complete your owner passkey setup next.");
        router.replace("/admin/setup");
      } else {
        await finish();
      }
    } catch (err) {
      setError(message(err));
      setBusy(false);
    }
  };

  if (view === "passkey") {
    return (
      <AuthCard
        title="Owner sign in"
        intro="Use the passkey saved on your phone or computer. You'll confirm with your fingerprint, face or screen lock."
      >
        <div className="space-y-3">
          <button type="button" onClick={passkeySignIn} disabled={busy || !supported} className={primaryButton}>
            <span
              className={`material-symbols-outlined text-[19px] leading-none ${
                busy ? "animate-spin" : ""
              }`}
            >
              {busy ? "progress_activity" : "passkey"}
            </span>
            {busy ? "Waiting for your device…" : "Sign in with passkey"}
          </button>
          {!supported && (
            <p className="text-[13px] text-earthy-teak">
              This browser can&apos;t use passkeys. Use the email code below, or open the admin in Chrome or Safari.
            </p>
          )}
          {error && <p role="alert" className="text-[13px] text-error font-medium">{error}</p>}
          <button
            type="button"
            onClick={() => {
              setView("email");
              setError("");
            }}
            className={secondaryButton}
          >
            <span className="material-symbols-outlined text-[18px] leading-none">mail</span>
            Use an email code instead
          </button>
          <p className="text-[12px] text-earthy-teak/90 pt-1">
            First time here? Choose the email code. You&apos;ll set up your passkey right after.
          </p>
        </div>
      </AuthCard>
    );
  }

  if (view === "email") {
    return (
      <AuthCard title="Sign in with email" intro="We'll send a 6-digit code to the owner's email.">
        <form onSubmit={sendCode} className="space-y-4">
          <div>
            <label htmlFor="login-email" className={labelClass}>Email</label>
            <input
              id="login-email"
              type="email"
              required
              autoComplete="email"
              inputMode="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={inputClass}
            />
          </div>
          <Turnstile onToken={setCaptcha} resetKey={captchaRound} />
          {error && <p role="alert" className="text-[13px] text-error font-medium">{error}</p>}
          <button
            type="submit"
            disabled={busy || !email || (Boolean(TURNSTILE_SITE_KEY) && !captcha)}
            className={primaryButton}
          >
            {busy && (
              <span className="material-symbols-outlined text-[18px] leading-none animate-spin">
                progress_activity
              </span>
            )}
            <span>{busy ? "Sending…" : "Send code"}</span>
          </button>
          <button type="button" onClick={() => setView("passkey")} className={secondaryButton}>
            Back to passkey
          </button>
        </form>
      </AuthCard>
    );
  }

  return (
    <AuthCard title="Enter your codes" intro={notice}>
      <form onSubmit={verify} className="space-y-4">
        <div>
          <label htmlFor="login-otp" className={labelClass}>Code from email</label>
          <input
            id="login-otp"
            required
            autoComplete="one-time-code"
            inputMode="numeric"
            pattern="\d{6}"
            maxLength={6}
            value={otp}
            onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
            placeholder="000000"
            className={`${inputClass} font-mono-label tracking-[0.4em] text-[20px]`}
          />
        </div>
        <div>
          <label htmlFor="login-recovery" className={labelClass}>Recovery code</label>
          <input
            id="login-recovery"
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            value={recovery}
            onChange={(e) => setRecovery(e.target.value.toUpperCase())}
            placeholder="XXXXX-XXXXX"
            className={`${inputClass} font-mono-label tracking-[0.12em]`}
          />
          <p className="text-[12px] text-earthy-teak mt-1.5">
            One of the codes you saved when you set up the admin. Each one works once. Leave it empty
            only the very first time you sign in.
          </p>
        </div>
        {error && <p role="alert" className="text-[13px] text-error font-medium">{error}</p>}
        <button type="submit" disabled={busy || otp.length !== 6} className={primaryButton}>
          {busy && (
            <span className="material-symbols-outlined text-[18px] leading-none animate-spin">
              progress_activity
            </span>
          )}
          <span>{busy ? "Checking…" : "Sign in"}</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setView("email");
            setOtp("");
            setError("");
          }}
          className={secondaryButton}
        >
          Send a new code
        </button>
      </form>
    </AuthCard>
  );
}
