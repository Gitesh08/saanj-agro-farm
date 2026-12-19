"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { saveBooking, useLiveData } from "@/lib/liveData";
import { adminToast } from "@/lib/adminToast";
import { buildBookingReminderUrl } from "@/lib/whatsapp";
import { csvCell } from "@/lib/csv";
import { groupOn, isOverdue, localISO, ROOM_LABEL, roomOn, shortDate } from "@/lib/stay";
import { useNow } from "@/lib/useNow";
import type { Booking, Cottage } from "@/lib/types";
import AdminShell from "./AdminShell";
import BookingDrawer from "./BookingDrawer";
import { StayButton, useStayActions } from "./useStayActions";

interface BookingsClientProps {
  cottages: Cottage[];
  openNewOnMount?: boolean;
}

type DateFilterMode = "all" | "today" | "date" | "month" | "custom";

type SegmentFilter =
  | "all"
  | "confirmed"
  | "checked-in"
  | "checked-out"
  | "pending"
  | "day"
  | "overnight"
  | "void";

const getTodayLocalISO = () => localISO(Date.now());

function getCurrentMonthLocal(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

function getMonthBounds(yyyyMm: string): { start: string; end: string } {
  const [yStr, mStr] = yyyyMm.split("-");
  const y = Number(yStr);
  const m = Number(mStr);
  if (!y || !m) {
    const today = getTodayLocalISO();
    return { start: today, end: today };
  }
  const lastDay = new Date(y, m, 0).getDate();
  return {
    start: `${yStr}-${mStr}-01`,
    end: `${yStr}-${mStr}-${String(lastDay).padStart(2, "0")}`,
  };
}

const formatShortDate = (iso: string) => (iso ? shortDate(iso) : "");

function formatMonthLabel(yyyyMm: string): string {
  const [yStr, mStr] = yyyyMm.split("-");
  const y = Number(yStr);
  const m = Number(mStr);
  if (!y || !m) return yyyyMm;
  return new Date(y, m - 1, 1).toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });
}

function bookingMatchesRange(
  b: Booking,
  startISO: string,
  endISO: string
): boolean {
  const from = startISO <= endISO ? startISO : endISO;
  const to = startISO <= endISO ? endISO : startISO;

  if (b.packageId === "day" || b.nights === 0 || b.checkOut <= b.checkIn) {
    return b.checkIn >= from && b.checkIn <= to;
  }
  // Overnight stay overlaps [from, to] if it arrives on/before `to` and checks out after `from`
  return b.checkIn <= to && b.checkOut > from;
}

function statusPillClass(status: Booking["status"]): string {
  switch (status) {
    case "Checked-In":
      return "bg-emerald-50 text-emerald-900 border-emerald-200";
    case "Confirmed":
      return "bg-sky-50 text-sky-900 border-sky-200";
    case "Due Today":
    case "Pending":
      return "bg-amber-50 text-amber-900 border-amber-200";
    case "Void":
      return "bg-red-50 text-red-800 border-red-200 line-through";
    case "Checked-Out":
      return "bg-stone-100 text-stone-700 border-stone-200";
    default:
      return "bg-stone-100 text-stone-700 border-stone-200";
  }
}

function DateInputBox({
  value,
  min,
  ariaLabel,
  onChange,
  className = "",
}: {
  value: string;
  min?: string;
  ariaLabel: string;
  onChange: (val: string) => void;
  className?: string;
}) {
  return (
    <div className={`relative flex items-center ${className}`}>
      <input
        type="date"
        value={value}
        min={min}
        aria-label={ariaLabel}
        onChange={(e) => onChange(e.target.value)}
        className="date-input-clean w-full h-10 pl-3 pr-9 appearance-none bg-warm-khadi-ivory/45 rounded-xl border border-earthy-teak/20 font-mono-label text-[12.5px] text-roasted-tamarind focus:border-roasted-tamarind outline-none"
      />
      <button
        type="button"
        tabIndex={-1}
        aria-label={`Open ${ariaLabel.toLowerCase()} picker`}
        onClick={(e) => {
          const input = e.currentTarget
            .previousElementSibling as HTMLInputElement | null;
          input?.focus();
          input?.showPicker?.();
        }}
        className="absolute right-3 top-1/2 -translate-y-1/2 text-earthy-teak hover:text-roasted-tamarind cursor-pointer flex items-center justify-center"
      >
        <span className="material-symbols-outlined text-[16px] leading-none">
          calendar_today
        </span>
      </button>
    </div>
  );
}

function LayoutToggle({
  layoutMode,
  onChange,
  showLabels,
  className = "",
}: {
  layoutMode: "table" | "grid";
  onChange: (mode: "table" | "grid") => void;
  showLabels?: boolean;
  className?: string;
}) {
  const options = [
    ["table", "Table", "table_rows"],
    ["grid", "Cards", "grid_view"],
  ] as const;

  return (
    <div
      className={`items-center bg-warm-khadi-ivory/70 border border-earthy-teak/15 rounded-xl p-0.5 shrink-0 h-10 ${className}`}
    >
      {options.map(([mode, label, icon]) => (
        <button
          key={mode}
          type="button"
          aria-label={`${label} View`}
          title={`${label} View`}
          onClick={() => onChange(mode)}
          className={`h-full inline-flex items-center justify-center gap-1.5 px-2.5 rounded-lg text-[11.5px] font-medium cursor-pointer transition-colors ${
            layoutMode === mode
              ? "bg-starlit-banyan-night text-warm-khadi-ivory"
              : "text-earthy-teak hover:text-roasted-tamarind"
          }`}
        >
          <span className="material-symbols-outlined text-[17px] leading-none">
            {icon}
          </span>
          {showLabels && <span>{label}</span>}
        </button>
      ))}
    </div>
  );
}

export default function BookingsClient({
  cottages,
  openNewOnMount = false,
}: BookingsClientProps) {
  const { bookings, packages } = useLiveData();
  const [viewMode, setViewMode] = useState<"bookings" | "rooms">("bookings");
  const [layoutMode, setLayoutMode] = useState<"table" | "grid">("table");

  const [dateMode, setDateMode] = useState<DateFilterMode>("all");
  const [singleDate, setSingleDate] = useState<string>(getTodayLocalISO);
  const [monthValue, setMonthValue] = useState<string>(getCurrentMonthLocal);
  const [customFrom, setCustomFrom] = useState<string>(getTodayLocalISO);
  const [customTo, setCustomTo] = useState<string>(getTodayLocalISO);

  const [segment, setSegment] = useState<SegmentFilter>("all");
  const [search, setSearch] = useState("");
  const [drawerOpen, setDrawerOpen] = useState(openNewOnMount);
  const [editingBooking, setEditingBooking] = useState<Booking | null>(null);
  const [defaultCottageId, setDefaultCottageId] = useState<string | undefined>();
  const [busyActionId, setBusyActionId] = useState<string | null>(null);

  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const syncDb = () => {
      if (typeof window !== "undefined") {
        if (window.innerWidth < 768) {
          setLayoutMode("grid");
        }
        if (new URLSearchParams(window.location.search).get("new") === "1") {
          setDrawerOpen(true);
        }
      }
    };

    const timer = setTimeout(syncDb, 0);
    return () => {
      clearTimeout(timer);
    };
  }, []);

  const now = useNow();
  const todayISO = localISO(now);
  const stay = useStayActions();

  // First filter by Date / Period so segment counts reflect the selected date scope
  const dateScopedBookings = useMemo(() => {
    if (dateMode === "all") return bookings;
    if (dateMode === "today") {
      return bookings.filter((b) => groupOn(b, todayISO, todayISO) !== null);
    }
    if (dateMode === "date") {
      return bookings.filter((b) => groupOn(b, singleDate, todayISO) !== null);
    }
    if (dateMode === "month") {
      const { start, end } = getMonthBounds(monthValue);
      return bookings.filter((b) => bookingMatchesRange(b, start, end));
    }
    return bookings.filter((b) => bookingMatchesRange(b, customFrom, customTo));
  }, [bookings, dateMode, todayISO, singleDate, monthValue, customFrom, customTo]);

  const counts: Record<SegmentFilter, number> = useMemo(
    () => ({
      all: dateScopedBookings.length,
      confirmed: dateScopedBookings.filter((b) => b.status === "Confirmed")
        .length,
      "checked-in": dateScopedBookings.filter((b) => b.status === "Checked-In")
        .length,
      "checked-out": dateScopedBookings.filter((b) => b.status === "Checked-Out")
        .length,
      pending: dateScopedBookings.filter(
        (b) => b.status === "Due Today" || b.status === "Pending"
      ).length,
      day: dateScopedBookings.filter((b) => b.packageId === "day").length,
      overnight: dateScopedBookings.filter((b) => b.packageId === "overnight")
        .length,
      void: dateScopedBookings.filter((b) => b.status === "Void").length,
    }),
    [dateScopedBookings]
  );

  const filtered = useMemo(() => {
    return dateScopedBookings.filter((b) => {
      if (segment === "confirmed" && b.status !== "Confirmed") return false;
      if (segment === "checked-in" && b.status !== "Checked-In") return false;
      if (segment === "checked-out" && b.status !== "Checked-Out") return false;
      if (
        segment === "pending" &&
        b.status !== "Due Today" &&
        b.status !== "Pending"
      )
        return false;
      if (segment === "day" && b.packageId !== "day") return false;
      if (segment === "overnight" && b.packageId !== "overnight") return false;
      if (segment === "void" && b.status !== "Void") return false;

      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return (
          b.guestName.toLowerCase().includes(q) ||
          b.phone.toLowerCase().includes(q) ||
          b.ref.toLowerCase().includes(q) ||
          b.cottageName.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [dateScopedBookings, segment, search]);

  useEffect(() => {
    if (!listRef.current) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.fromTo(
      listRef.current,
      { y: 8 },
      { y: 0, duration: 0.25, ease: "power2.out", clearProps: "transform" }
    );
  }, [viewMode, layoutMode, dateMode, segment]);

  const handleSaved = (saved: Booking) => {
    adminToast.success(
      `Booking saved · ${saved.ref}`,
      `${saved.guestName} · ${saved.cottageName}`
    );
  };

  const handleDeleted = () => {
    adminToast.info("Booking deleted", "Removed from the bookings ledger.");
  };

  const handleToggleVoid = async (e: React.MouseEvent, booking: Booking) => {
    e.stopPropagation();
    const key = `void-${booking.id}`;
    setBusyActionId(key);
    const isVoid = booking.status === "Void";
    const nextStatus = isVoid
      ? booking.balanceAmount > 0
        ? "Due Today"
        : "Confirmed"
      : "Void";
    try {
      await saveBooking(booking.id, { status: nextStatus });
      adminToast.info(
        isVoid ? `Restored ${booking.ref}` : `Marked ${booking.ref} as Void`,
        isVoid ? `Status set to ${nextStatus}` : `${booking.guestName} voided`
      );
    } catch (err) {
      adminToast.error(
        "Couldn't update booking",
        err instanceof Error ? err.message : "Try again in a moment."
      );
    } finally {
      setBusyActionId(null);
    }
  };

  const handleExportCsv = () => {
    const headers = [
      "Booking ID",
      "Guest Name",
      "Phone",
      "Package",
      "Room",
      "Check-In",
      "Check-In Time",
      "Check-Out",
      "Check-Out Time",
      "Adults",
      "Children",
      "Meals",
      "Total (INR)",
      "Paid (INR)",
      "Balance (INR)",
      "Status",
    ];

    const rows = filtered.map((b) =>
      [
        b.ref,
        b.guestName,
        b.phone,
        b.packageName,
        b.cottageName,
        b.checkIn,
        b.checkInTime || "",
        b.checkOut,
        b.checkOutTime || "",
        b.adults,
        b.children,
        b.mealLabel,
        b.totalAmount,
        b.paidAmount,
        b.balanceAmount,
        b.status,
      ]
        .map(csvCell)
        .join(",")
    );

    const csv = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `saanj-bookings-${todayISO}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    adminToast.success(
      "CSV downloaded",
      `Exported ${filtered.length} ${filtered.length === 1 ? "booking" : "bookings"} (${dateScopeLabel})`
    );
  };

  // Room occupancy on the selected room-check date (defaults to singleDate / Today)
  const roomCheckDate =
    dateMode === "date"
      ? singleDate
      : dateMode === "custom"
      ? customFrom
      : todayISO;
  const unitCottages = cottages.filter((c) => c.id !== "buyout");
  const rooms = unitCottages.map((room) => ({ room, ...roomOn(bookings, room.id, roomCheckDate, now) }));
  const vacantCount = rooms.filter((r) => r.state === "free").length;


  const dateScopeLabel =
    dateMode === "all"
      ? "All Dates"
      : dateMode === "today"
      ? `Today (${formatShortDate(todayISO)})`
      : dateMode === "date"
      ? formatShortDate(singleDate)
      : dateMode === "month"
      ? formatMonthLabel(monthValue)
      : `${formatShortDate(customFrom)} to ${formatShortDate(customTo)}`;

  const hasActiveFilters =
    dateMode !== "all" || segment !== "all" || search.trim().length > 0;

  return (
    <AdminShell
      pageTitle="Bookings"
      onNewBooking={() => {
        setEditingBooking(null);
        setDefaultCottageId(undefined);
        setDrawerOpen(true);
      }}
    >
      {/* Clean Page Title & Compact Control Bar */}
      <div className="flex flex-col gap-3.5 mb-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="font-editorial text-[26px] sm:text-[32px] text-roasted-tamarind leading-tight font-normal">
              Bookings Registry
            </h1>
            <p className="text-[12.5px] text-earthy-teak mt-0.5">
              {viewMode === "bookings"
                ? `${filtered.length} of ${bookings.length} ${
                    bookings.length === 1 ? "entry" : "entries"
                  } · ${dateScopeLabel}`
                : `${vacantCount} of ${unitCottages.length} rooms free on ${formatShortDate(
                    roomCheckDate
                  )}`}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2">
            <div className="inline-flex h-10 bg-white border border-earthy-teak/20 rounded-xl p-0.5">
              <button
                type="button"
                onClick={() => setViewMode("bookings")}
                className={`h-full inline-flex items-center px-3 sm:px-3.5 rounded-lg text-[12px] font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                  viewMode === "bookings"
                    ? "bg-starlit-banyan-night text-warm-khadi-ivory"
                    : "text-earthy-teak hover:text-roasted-tamarind"
                }`}
              >
                Bookings ({dateScopedBookings.length})
              </button>
              <button
                type="button"
                onClick={() => setViewMode("rooms")}
                className={`h-full inline-flex items-center px-3 sm:px-3.5 rounded-lg text-[12px] font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                  viewMode === "rooms"
                    ? "bg-starlit-banyan-night text-warm-khadi-ivory"
                    : "text-earthy-teak hover:text-roasted-tamarind"
                }`}
              >
                Rooms ({vacantCount}/{unitCottages.length})
              </button>
            </div>

            {viewMode === "bookings" && (
              <button
                type="button"
                onClick={handleExportCsv}
                title="Download filtered bookings as CSV"
                className="h-10 inline-flex items-center gap-1.5 px-3 sm:px-3.5 rounded-xl bg-white border border-earthy-teak/20 text-[12px] font-medium text-roasted-tamarind hover:bg-sandstone-courtyard/50 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
              >
                <span className="material-symbols-outlined text-[16px] leading-none">
                  download
                </span>
                <span className="sm:hidden">CSV</span>
                <span className="hidden sm:inline">Export CSV</span>
              </button>
            )}
          </div>
        </div>

        {/* Compact Filter Toolbar (No horizontal overflow or orphan rows) */}
        {viewMode === "bookings" && (
          <div className="bg-white rounded-2xl border border-earthy-teak/15 p-3 sm:p-3.5 space-y-2.5">
            {/* Desktop single bar / Mobile compact 2-row grid */}
            <div className="flex flex-col lg:flex-row lg:items-center gap-2.5">
              {/* Row 1 on mobile: Search + Table/Cards toggle side-by-side */}
              <div className="flex items-center gap-2 flex-1 min-w-0">
                <div className="relative flex-1 min-w-0 flex items-center">
                  <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-earthy-teak text-[18px] leading-none pointer-events-none">
                    search
                  </span>
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search guest, room or phone..."
                    className="w-full h-10 pl-9 pr-8 bg-warm-khadi-ivory/40 border border-earthy-teak/20 rounded-xl text-[13px] text-roasted-tamarind outline-none focus:border-roasted-tamarind"
                  />
                  {search && (
                    <button
                      type="button"
                      aria-label="Clear search"
                      onClick={() => setSearch("")}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-earthy-teak hover:text-roasted-tamarind cursor-pointer flex items-center justify-center"
                    >
                      <span className="material-symbols-outlined text-[16px] leading-none">
                        close
                      </span>
                    </button>
                  )}
                </div>

                <LayoutToggle
                  layoutMode={layoutMode}
                  onChange={setLayoutMode}
                  className="inline-flex lg:hidden"
                />
              </div>

              {/* Row 2 on mobile / Right cluster on Desktop: Compact Dropdowns */}
              <div className="grid grid-cols-2 lg:flex lg:items-center gap-2.5 shrink-0">
                {/* Filter By Period Dropdown */}
                <div className="min-w-0 lg:w-44">
                  <label className="block lg:hidden font-mono-label text-[10px] uppercase tracking-wider text-earthy-teak mb-1">
                    Filter By
                  </label>
                  <div className="relative flex items-center">
                    <select
                      aria-label="Filter by date range"
                      value={dateMode}
                      onChange={(e) =>
                        setDateMode(e.target.value as DateFilterMode)
                      }
                      className="w-full h-10 pl-3 pr-9 appearance-none bg-warm-khadi-ivory/45 border border-earthy-teak/20 rounded-xl text-[13px] font-medium text-roasted-tamarind outline-none focus:border-roasted-tamarind cursor-pointer"
                    >
                      <option value="all">All Dates</option>
                      <option value="today">Today</option>
                      <option value="date">By Date</option>
                      <option value="month">By Month</option>
                      <option value="custom">Custom Range</option>
                    </select>
                    <span className="material-symbols-outlined text-[18px] text-earthy-teak pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 leading-none">
                      expand_more
                    </span>
                  </div>
                </div>

                {/* Filter By Status / Package Dropdown */}
                <div className="min-w-0 lg:w-48">
                  <label className="block lg:hidden font-mono-label text-[10px] uppercase tracking-wider text-earthy-teak mb-1">
                    Status / Plan
                  </label>
                  <div className="relative flex items-center">
                    <select
                      aria-label="Filter by status or package"
                      value={segment}
                      onChange={(e) =>
                        setSegment(e.target.value as SegmentFilter)
                      }
                      className="w-full h-10 pl-3 pr-9 appearance-none bg-warm-khadi-ivory/45 border border-earthy-teak/20 rounded-xl text-[13px] font-medium text-roasted-tamarind outline-none focus:border-roasted-tamarind cursor-pointer"
                    >
                      <option value="all">All ({counts.all})</option>
                      <option value="confirmed">
                        Confirmed ({counts.confirmed})
                      </option>
                      <option value="checked-in">
                        Checked-In ({counts["checked-in"]})
                      </option>
                      <option value="checked-out">
                        Checked-Out ({counts["checked-out"]})
                      </option>
                      <option value="pending">
                        Due / Pending ({counts.pending})
                      </option>
                      <option value="day">Day Picnic ({counts.day})</option>
                      <option value="overnight">
                        24h Stay ({counts.overnight})
                      </option>
                      <option value="void">Void ({counts.void})</option>
                    </select>
                    <span className="material-symbols-outlined text-[18px] text-earthy-teak pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 leading-none">
                      expand_more
                    </span>
                  </div>
                </div>

                <LayoutToggle
                  layoutMode={layoutMode}
                  onChange={setLayoutMode}
                  showLabels
                  className="hidden lg:inline-flex"
                />
              </div>
            </div>

            {/* Conditional Sub-Row: Only shown when By Date / By Month / Custom Range is chosen */}
            {dateMode === "date" && (
              <div className="pt-2.5 border-t border-earthy-teak/10 flex flex-wrap items-center gap-2">
                <span className="font-mono-label text-[11px] uppercase text-earthy-teak">
                  Date:
                </span>
                <DateInputBox
                  value={singleDate}
                  ariaLabel="Date filter"
                  onChange={setSingleDate}
                  className="flex-1 sm:flex-none sm:w-48"
                />
                {singleDate !== todayISO && (
                  <button
                    type="button"
                    onClick={() => setSingleDate(todayISO)}
                    className="h-10 px-3 rounded-xl border border-earthy-teak/20 text-[12px] font-medium text-roasted-tamarind hover:bg-warm-khadi-ivory cursor-pointer"
                  >
                    Jump to Today
                  </button>
                )}
              </div>
            )}

            {dateMode === "month" && (
              <div className="pt-2.5 border-t border-earthy-teak/10 flex flex-wrap items-center gap-2">
                <span className="font-mono-label text-[11px] uppercase text-earthy-teak w-full sm:w-auto">
                  Month:
                </span>
                {(() => {
                  const [yrStr, moStr] = monthValue.split("-");
                  const currentYr = new Date().getFullYear();
                  const years = [currentYr - 1, currentYr, currentYr + 1];
                  const months = [
                    ["01", "January"],
                    ["02", "February"],
                    ["03", "March"],
                    ["04", "April"],
                    ["05", "May"],
                    ["06", "June"],
                    ["07", "July"],
                    ["08", "August"],
                    ["09", "September"],
                    ["10", "October"],
                    ["11", "November"],
                    ["12", "December"],
                  ];
                  return (
                    <div className="grid grid-cols-2 sm:flex items-center gap-2.5 w-full sm:w-auto">
                      <div className="relative flex items-center sm:w-36">
                        <select
                          aria-label="Select month"
                          value={moStr || "01"}
                          onChange={(e) =>
                            setMonthValue(`${yrStr || currentYr}-${e.target.value}`)
                          }
                          className="w-full h-10 pl-3 pr-9 appearance-none bg-warm-khadi-ivory/45 rounded-xl border border-earthy-teak/20 text-[13px] font-medium text-roasted-tamarind focus:border-roasted-tamarind outline-none cursor-pointer"
                        >
                          {months.map(([mVal, mName]) => (
                            <option key={mVal} value={mVal}>
                              {mName}
                            </option>
                          ))}
                        </select>
                        <span className="material-symbols-outlined text-[18px] text-earthy-teak pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 leading-none">
                          expand_more
                        </span>
                      </div>
                      <div className="relative flex items-center sm:w-28">
                        <select
                          aria-label="Select year"
                          value={yrStr || String(currentYr)}
                          onChange={(e) =>
                            setMonthValue(`${e.target.value}-${moStr || "01"}`)
                          }
                          className="w-full h-10 pl-3 pr-9 appearance-none bg-warm-khadi-ivory/45 rounded-xl border border-earthy-teak/20 font-mono-label text-[13px] text-roasted-tamarind focus:border-roasted-tamarind outline-none cursor-pointer"
                        >
                          {years.map((y) => (
                            <option key={y} value={String(y)}>
                              {y}
                            </option>
                          ))}
                        </select>
                        <span className="material-symbols-outlined text-[18px] text-earthy-teak pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 leading-none">
                          expand_more
                        </span>
                      </div>
                    </div>
                  );
                })()}
              </div>
            )}

            {dateMode === "custom" && (
              <div className="pt-2.5 border-t border-earthy-teak/10 grid grid-cols-1 sm:grid-cols-2 lg:flex lg:items-center gap-2.5">
                <div className="flex items-center gap-2">
                  <span className="font-mono-label text-[11px] uppercase text-earthy-teak w-10 shrink-0">
                    From
                  </span>
                  <DateInputBox
                    value={customFrom}
                    ariaLabel="Start date"
                    onChange={(nextFrom) => {
                      setCustomFrom(nextFrom);
                      if (nextFrom > customTo) setCustomTo(nextFrom);
                    }}
                    className="flex-1 lg:w-44"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-mono-label text-[11px] uppercase text-earthy-teak w-10 lg:w-auto shrink-0">
                    To
                  </span>
                  <DateInputBox
                    value={customTo}
                    min={customFrom}
                    ariaLabel="End date"
                    onChange={setCustomTo}
                    className="flex-1 lg:w-44"
                  />
                </div>
              </div>
            )}

            {/* Minimal Active Filter Footer (only visible when filtering) */}
            {hasActiveFilters && (
              <div className="pt-2 border-t border-earthy-teak/10 flex items-center justify-between gap-2 text-[11.5px]">
                <span className="text-earthy-teak truncate">
                  Showing <strong className="text-roasted-tamarind">{filtered.length}</strong>{" "}
                  of {bookings.length} · {dateScopeLabel}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setDateMode("all");
                    setSegment("all");
                    setSearch("");
                  }}
                  className="font-mono-label text-[11px] font-semibold text-sunset-terracotta hover:underline cursor-pointer shrink-0"
                >
                  Reset Filters
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Main Content Stage */}
      <div ref={listRef}>
        {viewMode === "rooms" ? (
          <div className="space-y-4">
            <div className="bg-white rounded-xl border border-earthy-teak/15 p-3.5 flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex items-center gap-2 text-[13px] text-roasted-tamarind">
                <span className="material-symbols-outlined text-[18px] text-sunset-terracotta">
                  king_bed
                </span>
                <span>
                  Room Availability for{" "}
                  <strong>{formatShortDate(roomCheckDate)}</strong>
                </span>
              </div>
              <DateInputBox
                value={roomCheckDate}
                ariaLabel="Room status date"
                onChange={(val) => {
                  setDateMode("date");
                  setSingleDate(val);
                }}
                className="w-full sm:w-48"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              {rooms.map(({ room: cot, state, booking: activeBooking, next }) => {
                const isOccupied = Boolean(activeBooking);

                return (
                  <div
                    key={cot.id}
                    onClick={() => {
                      if (activeBooking) {
                        setEditingBooking(activeBooking);
                        setDefaultCottageId(undefined);
                      } else {
                        setEditingBooking(null);
                        setDefaultCottageId(cot.id);
                      }
                      setDrawerOpen(true);
                    }}
                    className={`rounded-xl p-4 border transition-colors cursor-pointer flex flex-col justify-between gap-3 bg-white ${
                      isOccupied
                        ? "border-amber-400/50 hover:border-amber-600"
                        : "border-paddy-olive/30 hover:border-paddy-olive"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-semibold text-[15px] text-roasted-tamarind">
                          {cot.name}
                        </h3>
                        <p className="font-mono-label text-[11px] text-earthy-teak mt-0.5">
                          {cot.isAC ? "AC Room" : "Non-AC"} · {cot.maxPax} Pax
                        </p>
                      </div>
                      <span
                        className={`px-2.5 py-0.5 rounded-full font-mono-label text-[10px] uppercase font-semibold shrink-0 border ${
                          state === "overdue"
                            ? "bg-error text-white border-error"
                            : isOccupied
                            ? "bg-amber-50 text-amber-900 border-amber-200"
                            : "bg-emerald-50 text-emerald-900 border-emerald-200"
                        }`}
                      >
                        {ROOM_LABEL[state]}
                      </span>
                    </div>

                    {activeBooking ? (
                      <div className="pt-3 border-t border-earthy-teak/10 flex items-center justify-between gap-2 text-[12px]">
                        <div className="min-w-0">
                          <div className="font-medium text-roasted-tamarind truncate">
                            {activeBooking.guestName} ({activeBooking.ref})
                          </div>
                          <div className="font-mono-label text-[11px] text-earthy-teak mt-0.5">
                            {activeBooking.nights > 0
                              ? `${formatShortDate(
                                  activeBooking.checkIn
                                )} → ${formatShortDate(activeBooking.checkOut)}`
                              : `${formatShortDate(
                                  activeBooking.checkIn
                                )} · Day Pass`}
                          </div>
                          {next && (
                            <div className="text-[11px] text-earthy-teak mt-0.5 truncate">Next: {next.guestName}</div>
                          )}
                        </div>
                        <a
                          href={buildBookingReminderUrl(activeBooking)}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          title="Send WhatsApp Reminder"
                          className="inline-flex items-center justify-center p-2 rounded-lg bg-paddy-olive/12 text-paddy-olive hover:bg-paddy-olive/20 shrink-0"
                        >
                          <span className="material-symbols-outlined text-[17px] leading-none">
                            chat
                          </span>
                        </a>
                      </div>
                    ) : (
                      <div className="pt-3 border-t border-earthy-teak/10 flex items-center justify-between text-[12px] text-paddy-olive font-medium">
                        <span>Available on {formatShortDate(roomCheckDate)}</span>
                        <span>+ Book →</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ) : layoutMode === "grid" ? (
          /* GRID CARDS VIEW */
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {filtered.map((b) => {
              const isVoid = b.status === "Void";
              return (
                <div
                  key={b.id}
                  onClick={() => {
                    setEditingBooking(b);
                    setDrawerOpen(true);
                  }}
                  className={`rounded-xl p-4 border transition-colors cursor-pointer flex flex-col justify-between gap-3 ${
                    isVoid
                      ? "bg-red-50/75 border-red-200/80 opacity-80 hover:border-red-300"
                      : "bg-white border-earthy-teak/15 hover:border-sunset-terracotta/45"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono-label text-[11px] font-semibold text-sunset-terracotta">
                          {b.ref}
                        </span>
                        {b.idVerified && (
                          <span className="material-symbols-outlined text-paddy-olive text-[15px]">
                            verified
                          </span>
                        )}
                      </div>
                      <h3
                        className={`font-semibold text-[15px] truncate mt-0.5 ${
                          isVoid
                            ? "line-through text-earthy-teak"
                            : "text-roasted-tamarind"
                        }`}
                      >
                        {b.guestName}
                      </h3>
                      <div className="font-mono-label text-[11px] text-earthy-teak mt-0.5">
                        {b.phone}
                      </div>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full border font-mono-label text-[10px] uppercase font-semibold shrink-0 ${statusPillClass(
                        b.status
                      )}`}
                    >
                      {b.status}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-[12px] py-2.5 border-y border-earthy-teak/10">
                    <div>
                      <span className="font-mono-label text-[10px] text-earthy-teak block uppercase">
                        Package · Room
                      </span>
                      <span className="font-medium text-roasted-tamarind block truncate">
                        {b.cottageName}
                      </span>
                      <span className="text-[11px] text-earthy-teak block truncate">
                        {b.packageName}
                      </span>
                    </div>
                    <div>
                      <span className="font-mono-label text-[10px] text-earthy-teak block uppercase">
                        Schedule · Pax
                      </span>
                      <span className="font-mono-label text-[11.5px] font-medium text-roasted-tamarind block">
                        {b.nights > 0
                          ? `${formatShortDate(b.checkIn)} → ${formatShortDate(
                              b.checkOut
                            )}`
                          : formatShortDate(b.checkIn)}
                      </span>
                      <span className="text-[11px] text-earthy-teak block">
                        {b.adults}A{b.children > 0 ? `+${b.children}C` : ""} ·{" "}
                        {b.mealLabel}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-[12px] tabular-nums">
                      <span className="font-mono-label font-semibold text-roasted-tamarind">
                        ₹{b.totalAmount.toLocaleString("en-IN")}
                      </span>
                      {b.balanceAmount > 0 && !isVoid ? (
                        <span className="ml-2 font-mono-label text-sunset-terracotta font-semibold">
                          Due ₹{b.balanceAmount.toLocaleString("en-IN")}
                        </span>
                      ) : (
                        <span className="ml-2 text-[11px] text-paddy-olive font-medium">
                          {isVoid ? "Voided" : "Paid"}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        title="Edit Booking"
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditingBooking(b);
                          setDrawerOpen(true);
                        }}
                        className="inline-flex items-center justify-center p-2 rounded-lg text-roasted-tamarind hover:bg-sandstone-courtyard cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-[16px] leading-none">
                          edit
                        </span>
                      </button>
                      <a
                        href={buildBookingReminderUrl(b)}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        title="Send WhatsApp Reminder"
                        className="inline-flex items-center justify-center p-2 rounded-lg text-paddy-olive hover:bg-paddy-olive/12"
                      >
                        <span className="material-symbols-outlined text-[16px] leading-none">
                          chat
                        </span>
                      </a>
                      {b.balanceAmount > 0 && !isVoid && (
                        <button
                          type="button"
                          disabled={stay.busyId === b.id}
                          title="Collect Balance"
                          onClick={(e) => {
                            e.stopPropagation();
                            stay.collect(b);
                          }}
                          className="inline-flex items-center justify-center p-2 rounded-lg bg-sunset-terracotta text-white cursor-pointer disabled:opacity-55"
                        >
                          <span
                            className={`material-symbols-outlined text-[16px] leading-none ${
                              stay.busyId === b.id ? "animate-spin" : ""
                            }`}
                          >
                            {stay.busyId === b.id
                              ? "progress_activity"
                              : "payments"}
                          </span>
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={busyActionId === `void-${b.id}`}
                        title={isVoid ? "Restore Booking" : "Void Entry"}
                        onClick={(e) => handleToggleVoid(e, b)}
                        className={`inline-flex items-center justify-center p-2 rounded-lg cursor-pointer disabled:opacity-55 ${
                          isVoid
                            ? "text-emerald-800 hover:bg-emerald-100"
                            : "text-error hover:bg-error/10"
                        }`}
                      >
                        <span
                          className={`material-symbols-outlined text-[16px] leading-none ${
                            busyActionId === `void-${b.id}` ? "animate-spin" : ""
                          }`}
                        >
                          {busyActionId === `void-${b.id}`
                            ? "progress_activity"
                            : isVoid
                            ? "undo"
                            : "block"}
                        </span>
                      </button>
                    </div>
                  </div>
                  <StayButton booking={b} today={todayISO} actions={stay} className="w-full" />
                </div>
              );
            })}

            {filtered.length === 0 && (
              <div className="col-span-full bg-white border border-earthy-teak/15 rounded-xl p-8 text-center text-[13px] text-earthy-teak">
                No bookings found for {dateScopeLabel}.
              </div>
            )}
          </div>
        ) : (
          /* TABLE VIEW (Crisp rules, right-aligned tabular figures, scrollable horizontally on mobile) */
          <div className="w-full overflow-hidden rounded-xl bg-white border border-earthy-teak/15">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-earthy-teak/15 text-earthy-teak text-[12px] font-medium">
                    <th className="py-3 px-3">Guest</th>
                    <th className="py-3 px-3">Room · Plan</th>
                    <th className="py-3 px-3">Schedule</th>
                    <th className="py-3 px-3 text-right">Amount</th>
                    <th className="py-3 px-3 text-center">Status</th>
                    <th className="py-3 px-3 text-right sticky right-0 bg-white">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-earthy-teak/10 text-[13px]">
                  {filtered.map((b) => {
                    const isVoid = b.status === "Void";
                    return (
                      <tr
                        key={b.id}
                        onClick={() => {
                          setEditingBooking(b);
                          setDrawerOpen(true);
                        }}
                        className={`transition-colors cursor-pointer ${
                          isVoid
                            ? "bg-red-50/70 opacity-75 hover:bg-red-100/50"
                            : "hover:bg-warm-khadi-ivory/60"
                        }`}
                      >
                        <td className="py-3 px-3">
                          <div className="font-medium text-roasted-tamarind flex items-center gap-1 whitespace-nowrap">
                            {/* Opens the booking, like the rest of the row, for keyboards too. */}
                            <button
                              type="button"
                              title={`Open ${b.guestName}'s booking`}
                              className={`max-w-[200px] truncate text-left cursor-pointer hover:underline underline-offset-2 ${
                                isVoid ? "line-through" : ""
                              }`}
                            >
                              {b.guestName}
                            </button>
                            {b.idVerified && (
                              <span className="material-symbols-outlined text-paddy-olive text-[15px]">
                                verified
                              </span>
                            )}
                          </div>
                          <div className="font-mono-label text-[11px] text-earthy-teak whitespace-nowrap">
                            <span className="font-semibold text-sunset-terracotta">{b.ref}</span> · {b.phone}
                          </div>
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <div className="font-medium text-roasted-tamarind">
                            {b.cottageName}
                          </div>
                          <div className="text-[11px] text-earthy-teak">
                            {b.packageName} · {b.adults}A{b.children > 0 ? `+${b.children}C` : ""}
                          </div>
                        </td>
                        <td className="py-3 px-3 font-mono-label text-[11px] whitespace-nowrap">
                          {b.nights > 0 ? (
                            <>
                              <div className="text-roasted-tamarind">
                                In: {formatShortDate(b.checkIn)}
                                {b.checkInTime ? ` · ${b.checkInTime}` : ""}
                              </div>
                              <div className="text-earthy-teak">
                                Out: {formatShortDate(b.checkOut)}
                                {b.checkOutTime ? ` · ${b.checkOutTime}` : ""}
                              </div>
                            </>
                          ) : (
                            <>
                              <div className="text-roasted-tamarind">
                                {formatShortDate(b.checkIn)}
                              </div>
                              <div className="text-earthy-teak">
                                {b.checkInTime || "09:00"}–
                                {b.checkOutTime || "18:00"}
                              </div>
                            </>
                          )}
                        </td>
                        <td className="py-3 px-3 text-right whitespace-nowrap tabular-nums">
                          <div className="text-roasted-tamarind">₹{b.totalAmount.toLocaleString("en-IN")}</div>
                          <div
                            className={`text-[11px] ${
                              b.balanceAmount > 0 && !isVoid
                                ? "text-sunset-terracotta font-semibold"
                                : "text-earthy-teak"
                            }`}
                          >
                            {isVoid
                              ? "Voided"
                              : b.balanceAmount > 0
                              ? `₹${b.balanceAmount.toLocaleString("en-IN")} due`
                              : "Paid"}
                          </div>
                        </td>
                        <td className="py-3 px-3 text-center whitespace-nowrap">
                          <span
                            className={`px-2 py-0.5 rounded-full border font-mono-label text-[10px] uppercase font-semibold ${statusPillClass(
                              b.status
                            )}`}
                          >
                            {b.status}
                          </span>
                          {isOverdue(b, now) && (
                            <div className="text-[11px] font-semibold text-error mt-1">Late checkout</div>
                          )}
                        </td>
                        <td className="py-3 px-3 text-right whitespace-nowrap sticky right-0 bg-white">
                          <div className="inline-flex items-center gap-1">
                            <StayButton booking={b} today={todayISO} actions={stay} compact className="mr-1" />
                            <a
                              href={buildBookingReminderUrl(b)}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={(e) => e.stopPropagation()}
                              title="Send WhatsApp Reminder"
                              className="inline-flex items-center justify-center p-1 rounded-lg text-paddy-olive hover:bg-paddy-olive/15 transition-colors"
                            >
                              <span className="material-symbols-outlined text-[17px] leading-none">
                                chat
                              </span>
                            </a>
                            {b.balanceAmount > 0 && !isVoid && (
                              <button
                                type="button"
                                disabled={stay.busyId === b.id}
                                title={`Collect ₹${b.balanceAmount.toLocaleString(
                                  "en-IN"
                                )}`}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  stay.collect(b);
                                }}
                                className="inline-flex items-center justify-center p-1 rounded-lg text-sunset-terracotta hover:bg-sunset-terracotta/15 cursor-pointer transition-colors disabled:opacity-55"
                              >
                                <span
                                  className={`material-symbols-outlined text-[17px] leading-none ${
                                    stay.busyId === b.id
                                      ? "animate-spin"
                                      : ""
                                  }`}
                                >
                                  {stay.busyId === b.id
                                    ? "progress_activity"
                                    : "payments"}
                                </span>
                              </button>
                            )}
                            <button
                              type="button"
                              disabled={busyActionId === `void-${b.id}`}
                              title={isVoid ? "Restore Booking" : "Void Booking"}
                              onClick={(e) => handleToggleVoid(e, b)}
                              className={`inline-flex items-center justify-center p-1 rounded-lg cursor-pointer transition-colors disabled:opacity-55 ${
                                isVoid
                                  ? "text-emerald-800 hover:bg-emerald-100"
                                  : "text-error hover:bg-error/10"
                              }`}
                            >
                              <span
                                className={`material-symbols-outlined text-[17px] leading-none ${
                                  busyActionId === `void-${b.id}`
                                    ? "animate-spin"
                                    : ""
                                }`}
                              >
                                {busyActionId === `void-${b.id}`
                                  ? "progress_activity"
                                  : isVoid
                                  ? "undo"
                                  : "block"}
                              </span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {filtered.length === 0 && (
                    <tr>
                      <td
                        colSpan={6}
                        className="py-10 text-center text-earthy-teak text-[13px]"
                      >
                        No bookings found for {dateScopeLabel}.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {stay.dialog}
      <BookingDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        booking={editingBooking}
        cottages={cottages}
        packages={packages}
        defaultCottageId={defaultCottageId}
        defaultCheckIn={dateMode === "date" ? singleDate : todayISO}
        onSaved={handleSaved}
        onDeleted={handleDeleted}
      />
    </AdminShell>
  );
}
