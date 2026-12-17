"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import SaanjWordMark from "@/components/public/SaanjWordMark";
import AdminSettingsPanel from "@/components/admin/AdminSettingsPanel";
import { endAdminSession } from "@/lib/adminAuth";

interface AdminShellProps {
  children: React.ReactNode;
  liveGuestsCount?: number;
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
  liveGuestsCount = 0,
  pageTitle = "Dashboard",
  onNewBooking,
}: AdminShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [settingsOpen, setSettingsOpen] = useState(false);

  const isDashboardActive = pathname === "/admin";
  const isBookingsActive = pathname.startsWith("/admin/bookings");
  const isRatesActive = pathname.startsWith("/admin/rates");

  const handleNewBookingClick = () => {
    if (onNewBooking) {
      onNewBooking();
    } else {
      router.push("/admin?new=1");
    }
  };

  const handleLogout = async () => {
    endAdminSession();
    setSettingsOpen(false);
    router.push("/admin/login");
  };

  return (
    <div className="min-h-screen bg-warm-khadi-ivory font-admin text-roasted-tamarind antialiased flex">
      {/* Desktop Sidebar (Clean 2-item focus) */}
      <aside className="hidden lg:flex fixed left-0 top-0 h-screen w-60 bg-starlit-banyan-night text-warm-khadi-ivory z-40 flex-col justify-between border-r border-black/10">
        <div className="flex flex-col">
          <div className="px-5 pt-6 pb-4 border-b border-white/10">
            <Link href="/" className="flex items-center gap-1.5">
              <img
                src="/saanj-agro-tourism-logo.webp"
                alt="Saanj Logo"
                className="h-11 w-auto object-contain"
              />
              <SaanjWordMark className="w-14 h-7 bg-warm-khadi-ivory" />
            </Link>
            <div className="mt-3 inline-flex items-center gap-1.5 px-2.5 py-1 bg-white/5 rounded border border-white/10">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              <span className="font-mono-label text-[11px] text-warm-khadi-ivory/90">
                {liveGuestsCount} Active Guests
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
              <Link href="/" className="lg:hidden flex items-center gap-1">
                <img
                  src="/saanj-agro-tourism-logo.webp"
                  alt="Saanj Logo"
                  className="h-10 w-auto object-contain"
                />
                <SaanjWordMark className="w-12 h-6 bg-roasted-tamarind" />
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
                <span>New Booking</span>
              </button>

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
          {children}
        </main>
      </div>

      {settingsOpen && (
        <AdminSettingsPanel
          onClose={() => setSettingsOpen(false)}
          onLogout={handleLogout}
        />
      )}
    </div>
  );
}
