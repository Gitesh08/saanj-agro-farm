"use client";

import { useEffect, useState } from "react";
import RecoveryCodesView from "./RecoveryCodesView";
import { adminToast } from "@/lib/adminToast";
import {
  addPasskey,
  createRecoveryCodes,
  deletePasskey,
  deviceName,
  getAccount,
  listPasskeys,
  signOutEverywhere,
  type Account,
  type PasskeyInfo,
} from "@/lib/adminApi";

const labelClass =
  "block font-mono-label text-[11px] uppercase tracking-[0.08em] text-earthy-teak mb-1";
const card = "rounded-lg bg-warm-khadi-ivory/80 border border-earthy-teak/15 p-4";
const smallButton =
  "inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded border border-earthy-teak/25 text-[12px] font-medium text-roasted-tamarind hover:bg-sandstone-courtyard cursor-pointer shrink-0 disabled:opacity-50";

function maskEmail(email: string) {
  const [name, domain] = email.split("@");
  return `${name.slice(0, 2)}${"•".repeat(Math.max(name.length - 2, 3))}@${domain}`;
}

function formatDate(value?: string) {
  if (!value) return "";
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}

export default function LiveAccountSettings({
  account,
  onAccountChange,
  onSignedOutEverywhere,
}: {
  account: Account;
  onAccountChange: (a: Account) => void;
  onSignedOutEverywhere: () => void;
}) {
  const [showEmail, setShowEmail] = useState(false);
  const [passkeys, setPasskeys] = useState<PasskeyInfo[] | null>(null);
  const [codes, setCodes] = useState<string[] | null>(null);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [confirmAll, setConfirmAll] = useState(false);

  useEffect(() => {
    listPasskeys().then(setPasskeys).catch(() => setPasskeys([]));
  }, []);

  const refresh = async () => {
    const [acc, list] = await Promise.all([getAccount(), listPasskeys()]);
    if (acc) onAccountChange(acc);
    setPasskeys(list);
  };

  const run = async (name: string, task: () => Promise<void>) => {
    setBusy(name);
    setError("");
    try {
      await task();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Something went wrong. Try again.";
      setError(msg);
      adminToast.error("Action failed", msg);
    } finally {
      setBusy("");
    }
  };

  if (codes) {
    return (
      <div className={card}>
        <span className={labelClass}>New recovery codes</span>
        <RecoveryCodesView codes={codes} onDone={() => setCodes(null)} doneLabel="Done" />
      </div>
    );
  }

  return (
    <>
      <div className={card}>
        <span className={labelClass}>Owner email</span>
        <div className="flex items-center justify-between gap-3">
          <span className="font-mono-label text-[13px] text-roasted-tamarind truncate">
            {showEmail ? account.email : maskEmail(account.email)}
          </span>
          <button type="button" onClick={() => setShowEmail((v) => !v)} className={smallButton}>
            <span className="material-symbols-outlined text-[15px] leading-none">
              {showEmail ? "visibility_off" : "visibility"}
            </span>
            {showEmail ? "Hide" : "Show"}
          </button>
        </div>
      </div>

      <div className={card}>
        <div className="flex items-center justify-between gap-3 mb-2">
          <span className={`${labelClass} mb-0`}>Passkeys</span>
          <button
            type="button"
            disabled={Boolean(busy)}
            onClick={() => run("add", async () => {
              await addPasskey(deviceName());
              await refresh();
              adminToast.success("Passkey added", "Saved for this device.");
            })}
            className={smallButton}
          >
            <span
              className={`material-symbols-outlined text-[15px] leading-none ${
                busy === "add" ? "animate-spin" : ""
              }`}
            >
              {busy === "add" ? "progress_activity" : "add"}
            </span>
            {busy === "add" ? "Waiting…" : "Add this device"}
          </button>
        </div>
        {passkeys === null ? (
          <p className="text-[13px] text-earthy-teak">Loading…</p>
        ) : (
          <ul className="divide-y divide-earthy-teak/10">
            {passkeys.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-3 py-2">
                <div className="min-w-0">
                  <div className="text-[14px] truncate">{p.name || "Passkey"}</div>
                  <div className="text-[12px] text-earthy-teak">Added {formatDate(p.createdAt)}</div>
                </div>
                {passkeys.length > 1 && (
                  <button
                    type="button"
                    disabled={Boolean(busy)}
                    onClick={() => run(`del-${p.id}`, async () => {
                      await deletePasskey(p.id);
                      await refresh();
                      adminToast.info("Passkey removed", p.name || "Device passkey removed.");
                    })}
                    className={smallButton}
                  >
                    {busy === `del-${p.id}` ? "Removing…" : "Remove"}
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
        <p className="text-[12px] text-earthy-teak mt-2">
          Add your laptop too, so losing one device never locks you out. iPhone and Android passkeys
          usually sync through iCloud Keychain or Google Password Manager.
        </p>
      </div>

      <div className={card}>
        <div className="flex items-center justify-between gap-3">
          <div>
            <span className={labelClass}>Recovery codes</span>
            <span className="text-[14px]">
              {account.recoveryCodesLeft} of {account.recoveryCodesTotal} left
            </span>
          </div>
          <button
            type="button"
            disabled={Boolean(busy)}
            onClick={() => run("codes", async () => {
              setCodes(await createRecoveryCodes());
              const acc = await getAccount();
              if (acc) onAccountChange(acc);
              adminToast.success("New recovery codes ready", "Save these codes somewhere safe.");
            })}
            className={smallButton}
          >
            <span
              className={`material-symbols-outlined text-[15px] leading-none ${
                busy === "codes" ? "animate-spin" : ""
              }`}
            >
              {busy === "codes" ? "progress_activity" : "autorenew"}
            </span>
            {busy === "codes" ? "Creating…" : "New codes"}
          </button>
        </div>
        {account.recoveryCodesLeft <= 3 && (
          <p className="text-[12px] text-sunset-terracotta font-medium mt-2">
            Running low. Make new codes; the old ones stop working.
          </p>
        )}
      </div>

      {error && <p role="alert" className="text-[13px] text-error font-medium">{error}</p>}

      <div className={card}>
        <span className={labelClass}>Other devices</span>
        {confirmAll ? (
          <div className="space-y-2">
            <p className="text-[13px]">This signs out every phone and computer, this one included.</p>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={() => setConfirmAll(false)} className={smallButton}>
                Cancel
              </button>
              <button
                type="button"
                disabled={Boolean(busy)}
                onClick={() => run("all", async () => {
                  await signOutEverywhere();
                  adminToast.info("Signed out everywhere", "All active sessions have been ended.");
                  onSignedOutEverywhere();
                })}
                className={`${smallButton} border-error/40 text-error`}
              >
                {busy === "all" ? "Signing out…" : "Sign out all"}
              </button>
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-3">
            <span className="text-[13px] text-earthy-teak">Lost a device or saw a sign-in alert?</span>
            <button type="button" onClick={() => setConfirmAll(true)} className={smallButton}>
              Sign out everywhere
            </button>
          </div>
        )}
      </div>
    </>
  );
}
