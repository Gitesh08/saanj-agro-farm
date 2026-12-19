"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import gsap from "gsap";
import SaanjWordMark from "@/components/public/SaanjWordMark";
import AdminSettingsPanel from "@/components/admin/AdminSettingsPanel";
import { AdminAuthSplash, AdminContentSkeleton } from "@/components/admin/AdminLoadingState";
import { adminToast, beginRouteTransition } from "@/lib/adminToast";
import { endAdminSession } from "@/lib/adminAuth";
import { AUTH_LIVE, getAccount, signOut, type Account } from "@/lib/adminApi";
import { useLiveData } from "@/lib/liveData";
import { guestCount, isHere } from "@/lib/stay";
import { INITIAL_DB } from "@/lib/store";
import { useNow } from "@/lib/useNow";
import type { Booking } from "@/lib/types";
import BookingDrawer from "@/components/admin/BookingDrawer";
import NotificationBell from "@/components/admin/NotificationBell";
import { useStayActions } from "@/components/admin/useStayActions";

interface AdminShellProps {
  children: React.ReactNode;
  pageTitle?: string;
  onNewBooking?: () => void;
}

const NAV_ITEMS = [
  { href: "/admin", label: "Dashboard", icon: "dashboard" },
  { href: "/admin/bookings", label: "All Bookings", icon: "hotel" },
  { href: "/admin/rates", label: "Rates & Photos", icon: "tune" },
];

export default function AdminShell({
  children,
  pageTitle = "Dashboard",
  onNewBooking,
}: AdminShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const live = useLiveData();
  const now = useNow();
  const stay = useStayActions();
  // A booking opened from the notifications, on whichever page the owner is.
  const [openBooking, setOpenBooking] = useState<Booking | null>(null);
  // Only guests who are checked in right now.
  const liveGuestsCount = live.bookings.filter(isHere).reduce((s, b) => s + guestCount(b), 0);
  // Live mode: the Worker decides who is signed in. Nothing is shown until it says yes.
  const [account, setAccount] = useState<Account | null>(null);
  const [checkFailed, setCheckFailed] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const mainContentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = mainContentRef.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const tween = gsap.fromTo(
      el,
      { y: 8, opacity: 0.92 },
      { y: 0, opacity: 1, duration: 0.24, ease: "power2.out", clearProps: "transform,opacity" }
    );
    return () => {
      tween.kill();
    };
  }, [pathname]);

  useEffect(() => {
    if (!AUTH_LIVE) return;
    let gone = false;
    getAccount()
      .then((acc) => {
        if (gone) return;
        if (!acc) router.replace("/admin/login");
        else if (!acc.setupComplete) router.replace("/admin/setup");
        else setAccount(acc);
      })
      .catch(() => !gone && setCheckFailed(true));
    return () => {
      gone = true;
    };
  }, [router]);

  const isDashboardActive = pathname === "/admin";
  const isBookingsActive = pathname.startsWith("/admin/bookings");
  const isRatesActive = pathname.startsWith("/admin/rates");

  const handleNewBookingClick = () => {
    if (onNewBooking) {
      onNewBooking();
    } else {
      beginRouteTransition();
      router.push("/admin?new=1");
    }
  };

  const handleLogout = async () => {
    if (signingOut) return;
    setSigningOut(true);
    const tid = adminToast.loading("Signing out…");
    beginRouteTransition();
    try {
      if (AUTH_LIVE) await signOut();
      else endAdminSession();
      setSettingsOpen(false);
      adminToast.update(tid, {
        tone: "success",
        title: "Signed out",
        detail: "Your Host Desk session has ended safely.",
      });
      router.push("/admin/login");
    } catch {
      setSigningOut(false);
      adminToast.update(tid, {
        tone: "error",
        title: "Couldn't sign out",
        detail: "Please try again.",
      });
    }
  };

  if (AUTH_LIVE && !account) {
    return (
      <AdminAuthSplash
        checkFailed={checkFailed}
        onRetry={() => window.location.reload()}
      />
    );
  }

  return (
    <div className="min-h-screen bg-warm-khadi-ivory font-admin text-roasted-tamarind antialiased flex pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)]">
      {/* Desktop Sidebar (Clean 2-item focus) */}
      <aside className="hidden lg:flex fixed left-0 top-0 h-screen w-60 bg-starlit-banyan-night text-warm-khadi-ivory z-40 flex-col justify-between border-r border-black/10">
        <div className="flex flex-col">
          <div className="px-5 pt-6 pb-4 border-b border-white/10">
            <Link href="/" onClick={beginRouteTransition} className="flex items-center gap-1.5">
              <img
                src="/saanj-agro-tourism-logo.webp"
                alt="Saanj Logo"
                width={512}
                height={512}
                decoding="async"
                className="w-11 h-11 object-contain shrink-0"
              />
              <SaanjWordMark className="w-14 h-7 bg-warm-khadi-ivory" />
            </Link>
            <div className="mt-3 inline-flex items-center gap-1.5 px-2.5 py-1 bg-white/5 rounded border border-white/10">
              <span className={`w-1.5 h-1.5 rounded-full ${liveGuestsCount ? "bg-emerald-400" : "bg-warm-khadi-ivory/35"}`} />
              <span className="font-mono-label text-[11px] text-warm-khadi-ivory/90">
                {liveGuestsCount} Active {liveGuestsCount === 1 ? "Guest" : "Guests"}
              </span>
            </div>
          </div>

          <nav className="flex flex-col gap-1 px-3 mt-4">
            {NAV_ITEMS.map((item) => {
              const active =
                item.href === "/admin"
                  ? isDashboardActive
                  : item.href === "/admin/bookings"
                  ? isBookingsActive
                  : isRatesActive;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => {
                    if (!active) beginRouteTransition();
                  }}
                  className={`flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-[13px] transition-colors ${
                    active
                      ? "bg-sunset-terracotta text-white font-medium"
                      : "text-warm-khadi-ivory/75 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  <span className="material-symbols-outlined text-[19px]">
                    {item.icon}
                  </span>
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="p-3 space-y-2 border-t border-white/10">
          <Link
            href="/"
            onClick={beginRouteTransition}
            className="flex items-center justify-center gap-2 w-full py-2 rounded-lg bg-white/8 hover:bg-white/15 text-[12px] text-warm-khadi-ivory transition-colors"
          >
            <span className="material-symbols-outlined text-[16px]">
              open_in_new
            </span>
            <span>View Public Site</span>
          </Link>

          <div className="bg-black/25 rounded-lg p-2.5 flex items-center justify-between">
            <div className="min-w-0">
              <div className="text-[12px] font-medium text-warm-khadi-ivory truncate">
                Saanj Admin
              </div>
              <div className="font-mono-label text-[10px] text-warm-khadi-ivory/60">
                Owner · Saanj
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              title="Settings"
              aria-label="Open settings"
              className="inline-flex items-center justify-center p-1.5 rounded hover:bg-white/10 text-warm-khadi-ivory/70 hover:text-white transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px] leading-none">
                settings
              </span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="lg:pl-60 flex-1 flex flex-col min-h-screen w-full">
        {/* Top Bar (Desktop & Mobile) */}
        <header className="sticky top-0 z-30 bg-warm-khadi-ivory/95 backdrop-blur-md border-b border-earthy-teak/15">
          <div className="h-14 sm:h-16 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <Link href="/" onClick={beginRouteTransition} className="lg:hidden flex items-center gap-1">
                <img
                  src="/saanj-agro-tourism-logo.webp"
                  alt="Saanj Logo"
                  width={512}
                  height={512}
                  decoding="async"
                  className="w-10 h-10 object-contain shrink-0"
                />
                <SaanjWordMark className="w-12 h-6 bg-roasted-tamarind max-[339px]:hidden" />
              </Link>
              <span className="hidden lg:inline font-mono-label text-[11px] uppercase tracking-wider text-earthy-teak">
                Saanj Host Desk ·{" "}
                <strong className="text-roasted-tamarind">{pageTitle}</strong>
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleNewBookingClick}
                className="flex items-center gap-1.5 bg-sunset-terracotta text-white hover:bg-primary px-3.5 py-2 rounded-lg text-[12px] font-semibold transition-colors cursor-pointer"
              >
                <span className="material-symbols-outlined text-[17px]">
                  add
                </span>
                <span>
                  New<span className="hidden min-[380px]:inline"> Booking</span>
                </span>
              </button>

              <NotificationBell
                bookings={live.bookings}
                now={now}
                actions={stay}
                onOpenBooking={setOpenBooking}
              />

              <button
                type="button"
                onClick={() => setSettingsOpen(true)}
                title="Settings"
                aria-label="Open settings"
                className="inline-flex items-center justify-center lg:hidden p-2 rounded-lg border border-earthy-teak/20 text-earthy-teak hover:text-roasted-tamarind cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px] leading-none">
                  settings
                </span>
              </button>
            </div>
          </div>

          {/* Mobile 3-Tab Switcher (Instant 1-tap navigation on phones) */}
          <div className="lg:hidden grid grid-cols-3 border-t border-earthy-teak/10 bg-sandstone-courtyard/50">
            {NAV_ITEMS.map((item) => {
              const active =
                item.href === "/admin"
                  ? isDashboardActive
                  : item.href === "/admin/bookings"
                  ? isBookingsActive
                  : isRatesActive;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => {
                    if (!active) beginRouteTransition();
                  }}
                  className={`flex items-center justify-center gap-1.5 py-2.5 text-[11px] sm:text-[12px] font-semibold border-b-2 transition-colors ${
                    active
                      ? "border-sunset-terracotta text-roasted-tamarind bg-warm-khadi-ivory/70"
                      : "border-transparent text-earthy-teak"
                  }`}
                >
                  <span className="material-symbols-outlined text-[17px]">
                    {item.icon}
                  </span>
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>
        </header>

        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-8">
          {live.error && (
            <div role="status" className="mb-4 flex items-center gap-2 rounded-xl bg-marigold-dusk/15 border border-marigold-dusk/40 px-3.5 py-2.5 text-[13px] text-roasted-tamarind">
              <span className="material-symbols-outlined text-[18px] leading-none text-sunset-terracotta">cloud_off</span>
              <span>{live.error}</span>
            </div>
          )}
          <div ref={mainContentRef}>
            {AUTH_LIVE && !live.loaded && !live.error ? (
              <AdminContentSkeleton />
            ) : (
              children
            )}
          </div>
        </main>
      </div>

      {stay.dialog}
      <BookingDrawer
        open={Boolean(openBooking)}
        onClose={() => setOpenBooking(null)}
        booking={openBooking}
        cottages={INITIAL_DB.cottages}
        packages={live.packages}
        onSaved={(b) => adminToast.success(`Booking saved · ${b.ref}`, `${b.guestName} · ${b.cottageName}`)}
        onDeleted={() => adminToast.info("Booking deleted", "Removed from the bookings list.")}
      />

      {settingsOpen && (
        <AdminSettingsPanel
          account={account}
          onAccountChange={setAccount}
          onClose={() => setSettingsOpen(false)}
          onLogout={handleLogout}
          signingOut={signingOut}
        />
      )}
    </div>
  );
}
