"use client";

import { useState } from "react";
import { buildBookingReminderUrl } from "@/lib/whatsapp";
import type { Booking, Cottage, PackageRate } from "@/lib/types";
import AdminShell from "./AdminShell";
import BookingDrawer from "./BookingDrawer";

interface BookingsClientProps {
  initialBookings: Booking[];
  cottages: Cottage[];
  packages: PackageRate[];
  openNewOnMount?: boolean;
}

type SegmentFilter =
  | "all"
  | "checked-in"
  | "upcoming"
  | "day-picnic"
  | "buyouts";

export default function BookingsClient({
  initialBookings,
  cottages,
  packages,
  openNewOnMount = false,
}: BookingsClientProps) {
  const [bookings, setBookings] = useState<Booking[]>(initialBookings);
  const [viewMode, setViewMode] = useState<"bookings" | "rooms">("bookings");
  const [layoutMode, setLayoutMode] = useState<"table" | "grid">("table");
  const [segment, setSegment] = useState<SegmentFilter>("all");
  const [search, setSearch] = useState("");
  const [drawerOpen, setDrawerOpen] = useState(openNewOnMount);
  const [editingBooking, setEditingBooking] = useState<Booking | null>(null);
  const [defaultCottageId, setDefaultCottageId] = useState<string | undefined>();
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const counts = {
    all: bookings.length,
    "checked-in": bookings.filter((b) => b.status === "Checked-In").length,
    upcoming: bookings.filter(
      (b) => b.status === "Confirmed" || b.status === "Pending"
    ).length,
    "day-picnic": bookings.filter((b) => b.packageId === "day").length,
    buyouts: bookings.filter((b) => b.packageId === "buyout").length,
  };

  const filtered = bookings.filter((b) => {
    if (segment === "checked-in" && b.status !== "Checked-In") return false;
    if (
      segment === "upcoming" &&
      b.status !== "Confirmed" &&
      b.status !== "Pending"
    )
      return false;
    if (segment === "day-picnic" && b.packageId !== "day") return false;
    if (segment === "buyouts" && b.packageId !== "buyout") return false;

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

  const handleSaved = (saved: Booking) => {
    setBookings((prev) => {
      const exists = prev.some((b) => b.id === saved.id);
      return exists
        ? prev.map((b) => (b.id === saved.id ? saved : b))
        : [saved, ...prev];
    });
    showToast(`Saved ${saved.ref} (${saved.guestName})`);
  };

  const handleDeleted = (id: string) => {
    setBookings((prev) => prev.filter((b) => b.id !== id));
    showToast("Booking removed from ledger");
  };

  const handleCollectBalance = async (
    e: React.MouseEvent,
    booking: Booking
  ) => {
    e.stopPropagation();
    const res = await fetch(`/api/bookings/${booking.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        paidAmount: booking.totalAmount,
        balanceAmount: 0,
        status: "Checked-In",
      }),
    });
    const data = await res.json();
    if (res.ok && data.booking) {
      handleSaved(data.booking);
      showToast(
        `Collected ₹${booking.balanceAmount.toLocaleString("en-IN")} from ${booking.guestName}`
      );
    }
  };

  const handleToggleVoid = async (
    e: React.MouseEvent,
    booking: Booking
  ) => {
    e.stopPropagation();
    const isVoid = booking.status === "Void";
    const nextStatus = isVoid
      ? booking.balanceAmount > 0
        ? "Due Today"
        : "Confirmed"
      : "Void";
    const res = await fetch(`/api/bookings/${booking.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        status: nextStatus,
      }),
    });
    const data = await res.json();
    if (res.ok && data.booking) {
      handleSaved(data.booking);
      showToast(
        isVoid
          ? `Restored ${booking.ref} (${nextStatus})`
          : `Marked ${booking.ref} as Void`
      );
    }
  };

  const activeStays = bookings.filter(
    (b) => b.status !== "Checked-Out" && b.status !== "Void"
  );
  const occupiedCottageIds = new Set(
    activeStays.flatMap((b) =>
      b.cottageIds && b.cottageIds.length > 0 ? b.cottageIds : [b.cottageId]
    )
  );
  const unitCottages = cottages.filter((c) => c.id !== "buyout");
  const vacantCount = unitCottages.filter(
    (c) => !occupiedCottageIds.has(c.id)
  ).length;
  const liveGuestsCount = activeStays.reduce(
    (s, b) => s + b.adults + b.children,
    0
  );
  const nonVoidBookings = bookings.filter((b) => b.status !== "Void");
  const totalBalanceDue = nonVoidBookings.reduce(
    (s, b) => s + b.balanceAmount,
    0
  );
  const totalCollected = nonVoidBookings.reduce(
    (s, b) => s + b.paidAmount,
    0
  );

  return (
    <AdminShell
      liveGuestsCount={liveGuestsCount}
      pageTitle="Bookings"
      onNewBooking={() => {
        setEditingBooking(null);
        setDefaultCottageId(undefined);
        setDrawerOpen(true);
      }}
    >
      {toast && (
        <div className="fixed bottom-5 right-5 left-5 sm:left-auto z-50 flex items-center gap-2 bg-starlit-banyan-night text-warm-khadi-ivory px-4 py-3 rounded-xl shadow-xl text-[13px]">
          <span className="material-symbols-outlined text-marigold-dusk text-[20px]">
            check_circle
          </span>
          <span>{toast}</span>
        </div>
      )}

      {/* Header & Quick Summary Strip */}
      <div className="flex flex-col gap-5 mb-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h1 className="font-editorial text-[28px] sm:text-[34px] text-roasted-tamarind leading-tight font-normal">
              Bookings &amp; Room Status
            </h1>
            <p className="text-[13px] text-earthy-teak mt-0.5">
              Tap any booking to edit, send a WhatsApp reminder, or check room
              availability.
            </p>
          </div>
          <div className="flex items-center gap-2 self-start sm:self-auto">
            <div className="inline-flex bg-white border border-earthy-teak/20 rounded-lg p-0.5">
              <button
                type="button"
                onClick={() => setViewMode("bookings")}
                className={`px-3 py-1.5 rounded-md text-[12px] font-medium cursor-pointer transition-colors ${
                  viewMode === "bookings"
                    ? "bg-starlit-banyan-night text-warm-khadi-ivory"
                    : "text-earthy-teak hover:text-roasted-tamarind"
                }`}
              >
                Bookings ({bookings.length})
              </button>
              <button
                type="button"
                onClick={() => setViewMode("rooms")}
                className={`px-3 py-1.5 rounded-md text-[12px] font-medium cursor-pointer transition-colors ${
                  viewMode === "rooms"
                    ? "bg-starlit-banyan-night text-warm-khadi-ivory"
                    : "text-earthy-teak hover:text-roasted-tamarind"
                }`}
              >
                Rooms ({vacantCount}/{unitCottages.length} Vacant)
              </button>
            </div>

            <a
              href="/api/bookings/export"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white border border-earthy-teak/20 text-[12px] font-medium text-roasted-tamarind hover:bg-sandstone-courtyard/60 transition-colors"
            >
              <span className="material-symbols-outlined text-[16px]">
                download
              </span>
              <span className="hidden sm:inline">CSV</span>
            </a>
          </div>
        </div>

        {/* Compact 3-Metric Strip (Responsive on mobile & desktop) */}
        <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
          <div className="bg-white/90 border border-earthy-teak/15 rounded-xl p-3.5 sm:p-4">
            <span className="font-mono-label text-[10px] uppercase text-earthy-teak block">
              Active Guests
            </span>
            <span className="font-editorial text-[24px] sm:text-[28px] text-roasted-tamarind leading-tight">
              {liveGuestsCount}
            </span>
          </div>
          <div className="bg-white/90 border border-earthy-teak/15 rounded-xl p-3.5 sm:p-4">
            <span className="font-mono-label text-[10px] uppercase text-earthy-teak block">
              Collected
            </span>
            <span className="font-editorial text-[24px] sm:text-[28px] text-paddy-olive leading-tight tabular-nums">
              ₹{totalCollected.toLocaleString("en-IN")}
            </span>
          </div>
          <div className="bg-white/90 border border-earthy-teak/15 rounded-xl p-3.5 sm:p-4">
            <span className="font-mono-label text-[10px] uppercase text-earthy-teak block">
              Balance Due
            </span>
            <span className="font-editorial text-[24px] sm:text-[28px] text-sunset-terracotta leading-tight tabular-nums">
              ₹{totalBalanceDue.toLocaleString("en-IN")}
            </span>
          </div>
        </div>

        {/* Search + Scrollable Segment Filter Pills (Bookings view) */}
        {viewMode === "bookings" && (
          <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1 flex items-center">
            <span className="material-symbols-outlined absolute left-3 text-earthy-teak text-[18px]">
              search
            </span>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search guest name, phone, or booking ID (SJ-...)"
              className="w-full pl-9 pr-3 py-2.5 bg-white border border-earthy-teak/20 rounded-xl text-[13px] text-roasted-tamarind outline-none focus:border-sunset-terracotta"
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
            {(
              [
                ["all", "All"],
                ["checked-in", "Checked-In"],
                ["upcoming", "Upcoming"],
                ["day-picnic", "Day-Picnic"],
                ["buyouts", "Group Plan"],
              ] as const
            ).map(([key, label]) => {
              const active = segment === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setSegment(key)}
                  className={`px-3.5 py-2 rounded-lg text-[12px] font-medium transition-colors cursor-pointer whitespace-nowrap border ${
                    active
                      ? "bg-starlit-banyan-night text-warm-khadi-ivory border-starlit-banyan-night"
                      : "bg-white text-earthy-teak border-earthy-teak/15 hover:border-earthy-teak/40"
                  }`}
                >
                  {label} ({counts[key]})
                </button>
              );
            })}
          </div>

          {/* Table / Grid View Toggle (Available on Mobile & Desktop) */}
          <div className="inline-flex items-center bg-white border border-earthy-teak/20 rounded-lg p-0.5 shrink-0 self-start">
            <button
              type="button"
              title="Table View"
              onClick={() => setLayoutMode("table")}
              className={`p-1.5 rounded-md cursor-pointer transition-colors ${
                layoutMode === "table"
                  ? "bg-starlit-banyan-night text-warm-khadi-ivory"
                  : "text-earthy-teak hover:text-roasted-tamarind"
              }`}
            >
              <span className="material-symbols-outlined text-[18px]">
                table_rows
              </span>
            </button>
            <button
              type="button"
              title="Grid View"
              onClick={() => setLayoutMode("grid")}
              className={`p-1.5 rounded-md cursor-pointer transition-colors ${
                layoutMode === "grid"
                  ? "bg-starlit-banyan-night text-warm-khadi-ivory"
                  : "text-earthy-teak hover:text-roasted-tamarind"
              }`}
            >
              <span className="material-symbols-outlined text-[18px]">
                grid_view
              </span>
            </button>
          </div>
        </div>
        )}
      </div>

      {/* ROOMS VIEW: Occupied vs Vacant Cottages */}
      {viewMode === "rooms" ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {cottages.map((cot) => {
            const activeBooking = activeStays.find(
              (b) => b.cottageId === cot.id
            );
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
                className={`rounded-xl p-4 border transition-colors cursor-pointer flex flex-col justify-between gap-3 ${
                  isOccupied
                    ? "bg-white/95 border-amber-500/40 hover:border-amber-600"
                    : "bg-white/95 border-paddy-olive/35 hover:border-paddy-olive"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-semibold text-[15px] text-roasted-tamarind">
                      {cot.name}
                    </h3>
                    <p className="font-mono-label text-[11px] text-earthy-teak mt-0.5">
                      {cot.subtitle} · Max {cot.maxPax} Pax
                    </p>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full font-mono-label text-[10px] uppercase font-semibold shrink-0 ${
                      isOccupied
                        ? "bg-amber-100 text-amber-900"
                        : "bg-emerald-100 text-emerald-900"
                    }`}
                  >
                    {isOccupied ? "Occupied" : "Vacant"}
                  </span>
                </div>

                {activeBooking ? (
                  <div className="pt-3 border-t border-earthy-teak/10 flex items-center justify-between gap-2 text-[12px]">
                    <div className="min-w-0">
                      <div className="font-medium text-roasted-tamarind truncate">
                        {activeBooking.guestName} ({activeBooking.ref})
                      </div>
                      <div className="font-mono-label text-[11px] text-earthy-teak">
                        {activeBooking.checkIn} → {activeBooking.checkOut}
                      </div>
                    </div>
                    <a
                      href={buildBookingReminderUrl(activeBooking)}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      title="Send WhatsApp Reminder"
                      className="p-2 rounded-lg bg-paddy-olive/15 text-paddy-olive hover:bg-paddy-olive/25 shrink-0"
                    >
                      <span className="material-symbols-outlined text-[17px]">
                        chat
                      </span>
                    </a>
                  </div>
                ) : (
                  <div className="pt-3 border-t border-earthy-teak/10 flex items-center justify-between text-[12px] text-paddy-olive font-medium">
                    <span>Ready for check-in</span>
                    <span>+ Book Cottage →</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : layoutMode === "grid" ? (
        <>
          {/* GRID VIEW */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((b) => (
          <div
            key={b.id}
            onClick={() => {
              setEditingBooking(b);
              setDrawerOpen(true);
            }}
            className={`rounded-xl p-4 space-y-3 active:scale-[0.99] transition-all cursor-pointer border ${
              b.status === "Void"
                ? "bg-red-50/80 border-red-200 opacity-80"
                : "bg-white/95 border-earthy-teak/15"
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-[15px] text-roasted-tamarind truncate">
                    {b.guestName}
                  </span>
                  {b.idVerified && (
                    <span className="material-symbols-outlined text-paddy-olive text-[16px]">
                      verified
                    </span>
                  )}
                </div>
                <div className="font-mono-label text-[11px] text-earthy-teak mt-0.5">
                  {b.ref} · {b.phone}
                </div>
              </div>
              <span
                className={`px-2 py-0.5 rounded font-mono-label text-[10px] uppercase font-semibold shrink-0 ${
                  b.status === "Void"
                    ? "bg-error/15 text-error"
                    : b.status === "Due Today" || b.status === "Pending"
                    ? "bg-amber-100 text-amber-900"
                    : b.status === "Checked-In"
                    ? "bg-emerald-100 text-emerald-900"
                    : "bg-sandstone-courtyard text-roasted-tamarind"
                }`}
              >
                {b.status}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 text-[12px] py-2.5 border-y border-earthy-teak/10">
              <div>
                <span className="font-mono-label text-[10px] text-earthy-teak block uppercase">
                  Stay &amp; Unit
                </span>
                <span className="font-medium text-roasted-tamarind">
                  {b.cottageName}
                </span>
              </div>
              <div>
                <span className="font-mono-label text-[10px] text-earthy-teak block uppercase">
                  Dates · Pax
                </span>
                <span className="font-medium text-roasted-tamarind">
                  {b.checkIn} · {b.adults}A{b.children > 0 ? `+${b.children}C` : ""}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2">
              <div className="text-[12px]">
                <span className="text-earthy-teak">Total: </span>
                <strong className="font-mono-label text-roasted-tamarind">
                  ₹{b.totalAmount.toLocaleString("en-IN")}
                </strong>
                {b.balanceAmount > 0 && (
                  <span className="ml-2 font-mono-label text-sunset-terracotta font-semibold">
                    (Due ₹{b.balanceAmount.toLocaleString("en-IN")})
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  title="Edit Booking"
                  onClick={(e) => {
                    e.stopPropagation();
                    setEditingBooking(b);
                    setDrawerOpen(true);
                  }}
                  className="p-2 rounded-lg bg-sandstone-courtyard/70 text-roasted-tamarind hover:bg-sandstone-courtyard cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[16px]">
                    edit
                  </span>
                </button>
                <a
                  href={buildBookingReminderUrl(b)}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  title="Send WhatsApp Reminder"
                  className="p-2 rounded-lg bg-paddy-olive/15 text-paddy-olive"
                >
                  <span className="material-symbols-outlined text-[16px]">
                    chat
                  </span>
                </a>
                {b.balanceAmount > 0 && b.status !== "Void" && (
                  <button
                    type="button"
                    title="Collect Balance"
                    onClick={(e) => handleCollectBalance(e, b)}
                    className="p-2 rounded-lg bg-sunset-terracotta text-white cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[16px]">
                      payments
                    </span>
                  </button>
                )}
                <button
                  type="button"
                  title={b.status === "Void" ? "Restore Booking" : "Void Entry"}
                  onClick={(e) => handleToggleVoid(e, b)}
                  className={`p-2 rounded-lg cursor-pointer ${
                    b.status === "Void"
                      ? "bg-emerald-100 text-emerald-900"
                      : "bg-error/10 text-error"
                  }`}
                >
                  <span className="material-symbols-outlined text-[16px]">
                    {b.status === "Void" ? "undo" : "block"}
                  </span>
                </button>
              </div>
            </div>
          </div>
        ))}
        {filtered.length === 0 && (
          <div className="col-span-full bg-white/90 border border-earthy-teak/15 rounded-xl p-8 text-center text-[13px] text-earthy-teak">
            No bookings match your search.
          </div>
        )}
      </div>
        </>
      ) : (
        <>
      {/* TABLE VIEW (Scrollable on mobile, full width on desktop) */}
      <div className="w-full overflow-hidden rounded-xl bg-white/95 border border-earthy-teak/15">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-sandstone-courtyard/60 text-earthy-teak font-mono-label text-[11px] tracking-wide uppercase border-b border-earthy-teak/15">
                <th className="py-3 px-4">Booking ID</th>
                <th className="py-3 px-4">Guest</th>
                <th className="py-3 px-4">Room</th>
                <th className="py-3 px-4">Dates</th>
                <th className="py-3 px-4 text-center">Pax</th>
                <th className="py-3 px-4 text-right">Total</th>
                <th className="py-3 px-4 text-right">Balance</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-earthy-teak/10 text-[13px]">
              {filtered.map((b) => (
                <tr
                  key={b.id}
                  onClick={() => {
                    setEditingBooking(b);
                    setDrawerOpen(true);
                  }}
                  className={`transition-colors cursor-pointer ${
                    b.status === "Void"
                      ? "bg-red-50/75 opacity-75 hover:bg-red-100/60"
                      : "hover:bg-sandstone-courtyard/30"
                  }`}
                >
                  <td className="py-3 px-4 whitespace-nowrap">
                    <div className="font-mono-label font-semibold text-sunset-terracotta">
                      {b.ref}
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <div className="font-medium text-roasted-tamarind flex items-center gap-1">
                      <span>{b.guestName}</span>
                      {b.idVerified && (
                        <span className="material-symbols-outlined text-paddy-olive text-[15px]">
                          verified
                        </span>
                      )}
                    </div>
                    <div className="font-mono-label text-[11px] text-earthy-teak">
                      {b.phone}
                    </div>
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    <div className="font-medium text-roasted-tamarind">
                      {b.cottageName}
                    </div>
                  </td>
                  <td className="py-3 px-4 font-mono-label text-[11px] whitespace-nowrap">
                    {b.nights > 0 ? (
                      <>
                        <div className="text-roasted-tamarind">
                          In: {b.checkIn}
                        </div>
                        <div className="text-earthy-teak">
                          Out: {b.checkOut}
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="text-roasted-tamarind">{b.checkIn}</div>
                        <div className="text-earthy-teak">Day Pass</div>
                      </>
                    )}
                  </td>
                  <td className="py-3 px-4 text-center font-mono-label text-[12px] whitespace-nowrap">
                    {b.adults}A{b.children > 0 ? ` + ${b.children}C` : ""}
                  </td>
                  <td className="py-3 px-4 text-right font-mono-label">
                    ₹{b.totalAmount.toLocaleString("en-IN")}
                  </td>
                  <td className="py-3 px-4 text-right font-mono-label">
                    <span
                      className={
                        b.balanceAmount > 0
                          ? "text-sunset-terracotta font-semibold"
                          : "text-earthy-teak"
                      }
                    >
                      ₹{b.balanceAmount.toLocaleString("en-IN")}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-center">
                    <span
                      className={`px-2 py-0.5 rounded font-mono-label text-[10px] uppercase font-semibold ${
                        b.status === "Void"
                          ? "bg-error/10 text-error line-through"
                          : b.status === "Due Today" || b.status === "Pending"
                          ? "bg-amber-100 text-amber-900"
                          : b.status === "Checked-In"
                          ? "bg-emerald-100 text-emerald-900"
                          : "bg-sandstone-courtyard text-roasted-tamarind"
                      }`}
                    >
                      {b.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        title="Edit Booking"
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditingBooking(b);
                          setDrawerOpen(true);
                        }}
                        className="p-1.5 rounded-lg text-roasted-tamarind hover:bg-sandstone-courtyard cursor-pointer transition-colors"
                      >
                        <span className="material-symbols-outlined text-[17px]">
                          edit
                        </span>
                      </button>
                      <a
                        href={buildBookingReminderUrl(b)}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        title="Send WhatsApp Reminder"
                        className="p-1.5 rounded-lg text-paddy-olive hover:bg-paddy-olive/15 transition-colors"
                      >
                        <span className="material-symbols-outlined text-[17px]">
                          chat
                        </span>
                      </a>
                      {b.balanceAmount > 0 && b.status !== "Void" && (
                        <button
                          type="button"
                          title={`Collect ₹${b.balanceAmount.toLocaleString("en-IN")}`}
                          onClick={(e) => handleCollectBalance(e, b)}
                          className="p-1.5 rounded-lg text-sunset-terracotta hover:bg-sunset-terracotta/15 cursor-pointer transition-colors"
                        >
                          <span className="material-symbols-outlined text-[17px]">
                            payments
                          </span>
                        </button>
                      )}
                      <button
                        type="button"
                        title={
                          b.status === "Void" ? "Restore Booking" : "Void Booking"
                        }
                        onClick={(e) => handleToggleVoid(e, b)}
                        className={`p-1.5 rounded-lg cursor-pointer transition-colors ${
                          b.status === "Void"
                            ? "text-emerald-800 hover:bg-emerald-100"
                            : "text-error hover:bg-error/10"
                        }`}
                      >
                        <span className="material-symbols-outlined text-[17px]">
                          {b.status === "Void" ? "undo" : "block"}
                        </span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td
                    colSpan={9}
                    className="py-10 text-center text-earthy-teak text-[13px]"
                  >
                    No bookings match the current filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
        </>
      )}

      <BookingDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        booking={editingBooking}
        cottages={cottages}
        packages={packages}
        occupiedCottageIds={occupiedCottageIds}
        defaultCottageId={defaultCottageId}
        onSaved={handleSaved}
        onDeleted={handleDeleted}
      />
    </AdminShell>
  );
}
