"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ADMIN_EMAIL, DEFAULT_PASSWORD, getAdminPassword, startAdminSession } from "@/lib/adminAuth";
import { adminToast, beginRouteTransition } from "@/lib/adminToast";

export default function DemoLogin() {
  const router = useRouter();
  const [email, setEmail] = useState("sanjay@saanj.in");
  const [password, setPassword] = useState(DEFAULT_PASSWORD);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const fillDemo = () => {
    setEmail("sanjay@saanj.in");
    setPassword(DEFAULT_PASSWORD);
    setError("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      if (password && email.trim().toLowerCase() === ADMIN_EMAIL && password === getAdminPassword()) {
        startAdminSession();
        beginRouteTransition();
        adminToast.success("Signed in", "Welcome to Saanj Host Desk.");
        router.push("/admin");
        return;
      }
      setError("Invalid email or password.");
      adminToast.error("Sign in failed", "Check your email or password.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-warm-khadi-ivory flex flex-col items-center justify-center p-6">
      <div className="w-full max-w-md bg-sandstone-courtyard/90 border border-earthy-teak/20 rounded-xl p-8 shadow-sm">
        <div className="border-b border-earthy-teak/15 pb-5 mb-6">
          <p className="font-mono-label text-[11px] uppercase tracking-[0.12em] text-sunset-terracotta mb-1">
            Saanj Agro Tourism Resort
          </p>
          <h1 className="font-editorial text-[34px] text-roasted-tamarind leading-tight font-normal">
            Owner Portal Sign In
          </h1>
          <p className="text-[14px] text-earthy-teak mt-1">
            Access the Agro Ledger PMS, ID Vault, and live tariff controls.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="login-email"
              className="block font-mono-label text-[11px] uppercase tracking-[0.08em] text-earthy-teak mb-1"
            >
              Host Email
            </label>
            <input
              id="login-email"
              required
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setError("");
              }}
              placeholder="sanjay@saanj.in"
              className="w-full px-3.5 py-2.5 rounded-lg bg-warm-khadi-ivory border border-earthy-teak/25 text-[14px] text-roasted-tamarind focus:outline-none focus:border-sunset-terracotta"
            />
          </div>

          <div>
            <label
              htmlFor="login-password"
              className="block font-mono-label text-[11px] uppercase tracking-[0.08em] text-earthy-teak mb-1"
            >
              Password
            </label>
            <input
              id="login-password"
              required
              type="password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setError("");
              }}
              placeholder="••••••••"
              className="w-full px-3.5 py-2.5 rounded-lg bg-warm-khadi-ivory border border-earthy-teak/25 text-[14px] text-roasted-tamarind focus:outline-none focus:border-sunset-terracotta"
            />
          </div>

          <div className="rounded-lg bg-warm-khadi-ivory/80 border border-earthy-teak/15 p-3 flex items-center justify-between gap-2 text-[12px]">
            <div className="text-earthy-teak">
              <span className="font-mono-label text-[10px] uppercase block text-paddy-olive font-semibold">
                Demo Credentials
              </span>
              <span className="font-mono-label text-[11px] text-roasted-tamarind">
                {ADMIN_EMAIL} / {DEFAULT_PASSWORD}
              </span>
            </div>
            <button
              type="button"
              onClick={fillDemo}
              className="px-2.5 py-1 rounded border border-earthy-teak/25 text-[11px] font-medium text-roasted-tamarind hover:bg-sandstone-courtyard cursor-pointer shrink-0"
            >
              Fill Demo
            </button>
          </div>

          {error && <p className="text-[13px] text-error font-medium">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 inline-flex items-center justify-center gap-2 rounded-lg bg-starlit-banyan-night text-warm-khadi-ivory text-[13px] font-semibold uppercase tracking-[0.06em] hover:bg-roasted-tamarind transition-colors cursor-pointer disabled:opacity-60"
          >
            {loading && (
              <span className="material-symbols-outlined text-[18px] leading-none animate-spin">
                progress_activity
              </span>
            )}
            <span>{loading ? "Signing In..." : "Sign In to Admin Portal →"}</span>
          </button>
        </form>

        <div className="mt-6 pt-4 border-t border-earthy-teak/15 text-center">
          <Link
            href="/"
            className="text-[13px] text-earthy-teak hover:text-roasted-tamarind"
          >
            ← Return to Resort Website
          </Link>
        </div>
      </div>
    </div>
  );
}
