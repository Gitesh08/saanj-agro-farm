"use client";

import { useEffect, useState } from "react";
import { ADMIN_EMAIL } from "@/lib/adminAuth";
import { adminToast } from "@/lib/adminToast";
import ChangePasswordFlow from "@/components/admin/ChangePasswordFlow";
import LiveAccountSettings from "@/components/admin/auth/LiveAccountSettings";
import type { Account } from "@/lib/adminApi";
import SafariBarTint from "@/components/admin/SafariBarTint";

interface AdminSettingsPanelProps {
  /** Set in live mode (signed in through the Worker); null in the demo. */
  account: Account | null;
  onAccountChange: (a: Account) => void;
  onClose: () => void;
  onLogout: () => void;
  signingOut?: boolean;
}

const labelClass =
  "block font-mono-label text-[11px] uppercase tracking-[0.08em] text-earthy-teak mb-1";

function maskEmail(email: string) {
  const [name, domain] = email.split("@");
  return `${name.slice(0, 2)}${"•".repeat(Math.max(name.length - 2, 3))}@${domain}`;
}

export default function AdminSettingsPanel({
  account,
  onAccountChange,
  onClose,
  onLogout,
  signingOut = false,
}: AdminSettingsPanelProps) {
  const [showEmail, setShowEmail] = useState(false);
  const [changing, setChanging] = useState(false);
  const [success, setSuccess] = useState("");

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-starlit-banyan-night/60 backdrop-blur-sm p-0 sm:p-6"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="admin-settings-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-md bg-sandstone-courtyard border border-earthy-teak/20 rounded-t-2xl sm:rounded-xl shadow-xl max-h-[90vh] overflow-y-auto font-admin text-roasted-tamarind"
      >
        <div className="flex items-start justify-between gap-3 px-6 pt-6 pb-4 border-b border-earthy-teak/15">
          <div>
            <p className="font-mono-label text-[11px] uppercase tracking-[0.12em] text-sunset-terracotta mb-1">
              Owner Account
            </p>
            <h2 id="admin-settings-title" className="font-editorial text-[28px] leading-tight font-normal">
              Settings
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            title="Close"
            className="inline-flex items-center justify-center p-1.5 rounded-lg text-earthy-teak hover:text-roasted-tamarind hover:bg-warm-khadi-ivory/70 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px] leading-none">close</span>
          </button>
        </div>

        <div className="px-6 py-5 space-y-4">
          {account ? (
            <LiveAccountSettings
              account={account}
              onAccountChange={onAccountChange}
              onSignedOutEverywhere={() => window.location.assign("/admin/login")}
            />
          ) : (
            <>
              {/* Email */}
              <div className="rounded-lg bg-warm-khadi-ivory/80 border border-earthy-teak/15 p-4">
                <span className={labelClass}>Host Email</span>
                <div className="flex items-center justify-between gap-3">
                  <span className="font-mono-label text-[13px] text-roasted-tamarind truncate">
                    {showEmail ? ADMIN_EMAIL : maskEmail(ADMIN_EMAIL)}
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowEmail((v) => !v)}
                    className="flex items-center gap-1 px-2.5 py-1 rounded border border-earthy-teak/25 text-[11px] font-medium text-roasted-tamarind hover:bg-sandstone-courtyard cursor-pointer shrink-0"
                  >
                    <span className="material-symbols-outlined text-[15px]">
                      {showEmail ? "visibility_off" : "visibility"}
                    </span>
                    {showEmail ? "Hide" : "Show"}
                  </button>
                </div>
              </div>

              {/* Password */}
              <div className="rounded-lg bg-warm-khadi-ivory/80 border border-earthy-teak/15 p-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <span className={labelClass}>Password</span>
                    <span className="font-mono-label text-[13px] tracking-widest">••••••••</span>
                  </div>
                  {!changing && (
                    <button
                      type="button"
                      onClick={() => {
                        setChanging(true);
                        setSuccess("");
                      }}
                      className="flex items-center gap-1 px-2.5 py-1 rounded border border-earthy-teak/25 text-[11px] font-medium text-roasted-tamarind hover:bg-sandstone-courtyard cursor-pointer shrink-0"
                    >
                      <span className="material-symbols-outlined text-[15px]">lock_reset</span>
                      Change Password
                    </button>
                  )}
                </div>

                {success && <p className="mt-3 text-[13px] text-paddy-olive font-medium">{success}</p>}

                {changing && (
                  <ChangePasswordFlow
                    email={ADMIN_EMAIL}
                    onCancel={() => setChanging(false)}
                    onDone={(message) => {
                      setChanging(false);
                      setSuccess(message);
                      adminToast.success("Password updated", message);
                    }}
                  />
                )}
              </div>
            </>
          )}
        </div>

        <div className="px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:pb-6">
          <button
            type="button"
            disabled={signingOut}
            onClick={onLogout}
            className="w-full flex items-center justify-center gap-2 py-3.5 rounded-lg bg-starlit-banyan-night text-warm-khadi-ivory text-[13px] font-semibold uppercase tracking-[0.06em] hover:bg-roasted-tamarind transition-colors cursor-pointer disabled:opacity-60"
          >
            <span
              className={`material-symbols-outlined text-[18px] leading-none ${
                signingOut ? "animate-spin" : ""
              }`}
            >
              {signingOut ? "progress_activity" : "logout"}
            </span>
            <span>{signingOut ? "Signing Out..." : "Sign Out"}</span>
          </button>
        </div>
      </div>
      <SafariBarTint color="#EDE4D5" />
    </div>
  );
}
