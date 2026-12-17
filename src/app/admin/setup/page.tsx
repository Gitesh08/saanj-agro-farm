"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import AuthCard, { primaryButton } from "@/components/admin/auth/AuthCard";
import RecoveryCodesView from "@/components/admin/auth/RecoveryCodesView";
import {
  AUTH_LIVE,
  addPasskey,
  createRecoveryCodes,
  deviceName,
  getAccount,
  passkeysSupported,
  type Account,
} from "@/lib/adminApi";

/** One-time setup after the first email-code sign-in: add a passkey, then save recovery codes. */
export default function AdminSetupPage() {
  const router = useRouter();
  const [account, setAccount] = useState<Account | null>(null);
  const [codes, setCodes] = useState<string[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const acc = await getAccount().catch(() => null);
    if (!acc) return router.replace("/admin/login");
    setAccount(acc);
    return acc;
  }, [router]);

  useEffect(() => {
    if (!AUTH_LIVE) {
      router.replace("/admin");
      return;
    }
    // Only on first load: after codes are made, setup is complete but the codes must stay on screen.
    getAccount()
      .catch(() => null)
      .then((acc) => {
        if (!acc) router.replace("/admin/login");
        else if (acc.setupComplete) router.replace("/admin");
        else setAccount(acc);
      });
  }, [router]);

  const run = async (task: () => Promise<void>) => {
    setBusy(true);
    setError("");
    try {
      await task();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Try again.");
    } finally {
      setBusy(false);
    }
  };

  if (codes) {
    return (
      <AuthCard title="Save your recovery codes" wide>
        <RecoveryCodesView codes={codes} onDone={() => router.replace("/admin")} doneLabel="Open the admin" />
      </AuthCard>
    );
  }

  if (!account) {
    return (
      <AuthCard title="Setting up">
        <p className="text-[14px] text-earthy-teak">Checking your sign-in…</p>
      </AuthCard>
    );
  }

  const step = account.passkeys === 0 ? 1 : 2;

  return (
    <AuthCard
      title={step === 1 ? "Add a passkey" : "Create recovery codes"}
      intro={`Step ${step} of 2 · Signed in as ${account.email}`}
    >
      {step === 1 ? (
        <div className="space-y-4">
          <p className="text-[14px]">
            A passkey lets you sign in with your fingerprint, face or screen lock instead of a password.
            It stays on this device, and nobody can phish it. Add it on the phone you use most; you can
            add a laptop later from Settings.
          </p>
          {!passkeysSupported() && (
            <p className="text-[13px] text-error">
              This browser can&apos;t make passkeys. Open this page in Chrome, Safari or Edge.
            </p>
          )}
          {error && <p role="alert" className="text-[13px] text-error font-medium">{error}</p>}
          <button
            type="button"
            disabled={busy || !passkeysSupported()}
            onClick={() =>
              run(async () => {
                await addPasskey(deviceName());
                await load();
              })
            }
            className={primaryButton}
          >
            <span className="material-symbols-outlined text-[19px] leading-none">passkey</span>
            {busy ? "Waiting for your device…" : `Add passkey on this ${deviceName() === "This device" ? "device" : deviceName()}`}
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          <p className="text-[14px]">
            Your passkey is ready. Last step: 10 recovery codes for the day you lose your phone.
          </p>
          {error && <p role="alert" className="text-[13px] text-error font-medium">{error}</p>}
          <button
            type="button"
            disabled={busy}
            onClick={() => run(async () => setCodes(await createRecoveryCodes()))}
            className={primaryButton}
          >
            {busy ? "Creating…" : "Create recovery codes"}
          </button>
        </div>
      )}
    </AuthCard>
  );
}
