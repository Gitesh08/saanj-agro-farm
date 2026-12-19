"use client";

import { useEffect, useState } from "react";
import {
  addDays,
  clock,
  eatsOn,
  groupOn,
  guestCount,
  howLong,
  isHere,
  isOverdue,
  leaveDate,
  leaveTime,
  localISO,
  ROOM_LABEL,
  roomOn,
  shortDate,
  type DayGroup,
  type RoomState,
} from "@/lib/stay";
import { useNow } from "@/lib/useNow";
import { saveBooking, useLiveData } from "@/lib/liveData";
import { adminToast } from "@/lib/adminToast";
import { buildBookingReminderUrl } from "@/lib/whatsapp";
import type { Booking, Cottage } from "@/lib/types";
import AdminShell from "./AdminShell";
import BookingDrawer from "./BookingDrawer";
import { StayButton, useStayActions } from "./useStayActions";

interface DashboardClientProps {
  cottages: Cottage[];
}

function formatReadableDate(iso: string): string {
  if (!iso) return "";
  const dt = new Date(`${iso}T12:00:00`);
  return dt.toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

const formatShortDate = shortDate;

const GROUPS: { key: DayGroup; title: string }[] = [
  { key: "leaving", title: "Leaving" },
  { key: "arriving", title: "Arriving" },
  { key: "staying", title: "Staying" },
  { key: "done", title: "Checked out or cancelled" },
];

const ROOM_STYLE: Record<RoomState, { tile: string; pill: string }> = {
  free: { tile: "bg-white/95 border-earthy-teak/15 hover:border-paddy-olive/50", pill: "bg-emerald-100 text-emerald-900" },
  expected: { tile: "bg-sky-50/70 border-sky-200 hover:border-sky-400", pill: "bg-sky-100 text-sky-900" },
  booked: { tile: "bg-sky-50/70 border-sky-200 hover:border-sky-400", pill: "bg-sky-100 text-sky-900" },
  here: { tile: "bg-stone-100/80 border-stone-300 hover:border-stone-400", pill: "bg-starlit-banyan-night text-warm-khadi-ivory" },
  leaving: { tile: "bg-amber-50/70 border-amber-200 hover:border-amber-400", pill: "bg-amber-100 text-amber-900" },
  overdue: { tile: "bg-red-50/70 border-red-200 hover:border-red-400", pill: "bg-error text-white" },
};

function statusPillClass(status: Booking["status"]): string {
  switch (status) {
    case "Checked-In":
      return "bg-emerald-100 text-emerald-900 border-emerald-200";
    case "Confirmed":
      return "bg-sky-100 text-sky-900 border-sky-200";
    case "Due Today":
    case "Pending":
      return "bg-amber-100 text-amber-900 border-amber-200";
    case "Void":
      return "bg-red-100 text-red-800 border-red-200";
    case "Checked-Out":
      return "bg-stone-100 text-stone-700 border-stone-200";
    default:
      return "bg-stone-100 text-stone-700 border-stone-200";
  }
}

export default function DashboardClient({
  cottages,
}: DashboardClientProps) {
  const { bookings, packages } = useLiveData();
  const now = useNow();
  const todayISO = localISO(now);
  // null = follow today, so a dashboard left open overnight moves on by itself.
  const [pickedDate, setPickedDate] = useState<string | null>(null);
  const selectedDate = pickedDate ?? todayISO;
  const setSelectedDate = (iso: string) => setPickedDate(iso === todayISO ? null : iso);
  const stay = useStayActions();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingBooking, setEditingBooking] = useState<Booking | null>(null);
  const [defaultCottageId, setDefaultCottageId] = useState<string | undefined>();
  const [busyActionId, setBusyActionId] = useState<string | null>(null);

  useEffect(() => {
    const t = setTimeout(() => {
      if (
        typeof window !== "undefined" &&
        new URLSearchParams(window.location.search).get("new") === "1"
      ) {
        setDrawerOpen(true);
      }
    }, 0);
    return () => clearTimeout(t);
  }, []);

  const handleSaved = (saved: Booking) => {
    adminToast.success(
      `Booking saved · ${saved.ref}`,
      `${saved.guestName} · ${saved.cottageName}`
    );
  };

  const handleDeleted = () => {
    adminToast.info("Booking deleted", "Removed from the active ledger.");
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


  // Everything that happens on the chosen day, grouped by what the owner has to do.
  const grouped = GROUPS.map((g) => ({
    ...g,
    items: bookings
      .filter((b) => groupOn(b, selectedDate, todayISO) === g.key)
      .sort((a, b) => leaveTime(a).localeCompare(leaveTime(b))),
  })).filter((g) => g.items.length > 0);
  const dateBookings = grouped.flatMap((g) => g.items);
  const countIn = (key: DayGroup) => grouped.find((g) => g.key === key)?.items.length ?? 0;
  const activeDateBookings = bookings.filter((b) => eatsOn(b, selectedDate, todayISO));
  const guestsHere = bookings.filter(isHere).reduce((s, b) => s + guestCount(b), 0);

  const dateGuestsCount = activeDateBookings.reduce(
    (s, b) => s + b.adults + b.children,
    0
  );
  const dateVegCount = activeDateBookings.reduce(
    (s, b) =>
      s +
      (typeof b.vegCount === "number"
        ? b.vegCount
        : b.mealPlan === "veg"
        ? b.adults + b.children
        : 0),
    0
  );
  const dateNonVegCount = activeDateBookings.reduce(
    (s, b) =>
      s +
      (typeof b.nonVegCount === "number"
        ? b.nonVegCount
        : b.mealPlan === "mixed"
        ? b.adults + b.children
        : 0),
    0
  );

  const dateBalanceDue = dateBookings
    .filter((b) => b.status !== "Void")
    .reduce((s, b) => s + b.balanceAmount, 0);

  const unitCottages = cottages.filter((c) => c.id !== "buyout");
  const rooms = unitCottages.map((room) => ({ room, ...roomOn(bookings, room.id, selectedDate, now) }));
  const roomsBookedCount = rooms.filter((r) => r.state !== "free").length;

  const isToday = selectedDate === todayISO;
  const isTomorrow = selectedDate === addDays(todayISO, 1);

  return (
    <AdminShell
      pageTitle="Dashboard"
      onNewBooking={() => {
        setEditingBooking(null);
        setDefaultCottageId(undefined);
        setDrawerOpen(true);
      }}
    >
      {/* Header + Clean Date Switcher */}
      <div className="flex flex-col gap-4 mb-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <p className="font-mono-label text-[11px] uppercase tracking-[0.12em] text-sunset-terracotta">
              Daily Host View
            </p>
            <h1 className="font-editorial text-[26px] sm:text-[32px] text-roasted-tamarind leading-tight font-normal">
              {isToday
                ? "Today's Schedule"
                : isTomorrow
                ? "Tomorrow's Schedule"
                : formatReadableDate(selectedDate)}
            </h1>
          </div>
          <p className="text-[12px] text-earthy-teak">
            {formatReadableDate(selectedDate)}
          </p>
        </div>

        {/* Mobile-First Date Picker Bar */}
        <div className="bg-white border border-earthy-teak/15 rounded-xl p-2 sm:p-2.5 flex flex-wrap items-center gap-2 shadow-2xs">
          <div className="flex items-center gap-1.5 flex-1 min-w-0">
            <button
              type="button"
              onClick={() => setSelectedDate(addDays(selectedDate, -1))}
              aria-label="Previous day"
              className="w-10 h-10 shrink-0 rounded-lg border border-earthy-teak/20 bg-warm-khadi-ivory/60 hover:bg-sandstone-courtyard flex items-center justify-center text-roasted-tamarind cursor-pointer transition-colors"
            >
              <span className="material-symbols-outlined text-[20px]">
                chevron_left
              </span>
            </button>

            <div className="relative flex-1 min-w-0">
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => {
                  if (e.target.value) setSelectedDate(e.target.value);
                }}
                aria-label="Select date"
                className="date-input-clean w-full min-w-0 max-w-full h-10 pl-3 pr-9 appearance-none rounded-lg border border-earthy-teak/20 bg-warm-khadi-ivory/40 text-[14px] font-medium text-roasted-tamarind focus:outline-none focus:border-sunset-terracotta"
              />
              <button
                type="button"
                tabIndex={-1}
                aria-label="Open date calendar"
                onClick={(e) => {
                  const input = e.currentTarget
                    .previousElementSibling as HTMLInputElement | null;
                  input?.focus();
                  input?.showPicker?.();
                }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-earthy-teak hover:text-roasted-tamarind cursor-pointer flex items-center"
              >
                <span className="material-symbols-outlined text-[17px]">
                  calendar_today
                </span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setSelectedDate(addDays(selectedDate, 1))}
              aria-label="Next day"
              className="w-10 h-10 shrink-0 rounded-lg border border-earthy-teak/20 bg-warm-khadi-ivory/60 hover:bg-sandstone-courtyard flex items-center justify-center text-roasted-tamarind cursor-pointer transition-colors"
            >
              <span className="material-symbols-outlined text-[20px]">
                chevron_right
              </span>
            </button>
          </div>

          <div className="flex items-center gap-1.5 w-full sm:w-auto">
            <button
              type="button"
              onClick={() => setSelectedDate(todayISO)}
              className={`flex-1 sm:flex-none h-10 px-3.5 rounded-lg text-[12px] font-semibold transition-colors cursor-pointer ${
                isToday
                  ? "bg-starlit-banyan-night text-warm-khadi-ivory"
                  : "bg-warm-khadi-ivory text-roasted-tamarind border border-earthy-teak/20 hover:bg-sandstone-courtyard"
              }`}
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => setSelectedDate(addDays(todayISO, 1))}
              className={`flex-1 sm:flex-none h-10 px-3.5 rounded-lg text-[12px] font-semibold transition-colors cursor-pointer ${
                isTomorrow
                  ? "bg-starlit-banyan-night text-warm-khadi-ivory"
                  : "bg-warm-khadi-ivory text-roasted-tamarind border border-earthy-teak/20 hover:bg-sandstone-courtyard"
              }`}
            >
              Tomorrow
            </button>
          </div>
        </div>
      </div>

      {/* 4 Clean Summary Cards (2x2 on mobile, 4-col on desktop) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4 mb-6">
        <div className="bg-white/95 border border-earthy-teak/15 rounded-xl p-3.5 sm:p-4">
          <span className="font-mono-label text-[10px] uppercase text-earthy-teak block">
            {isToday ? "Guests Here Now" : "Bookings"}
          </span>
          <span className="font-editorial text-[26px] sm:text-[30px] text-roasted-tamarind leading-tight block mt-0.5">
            {isToday ? guestsHere : dateBookings.filter((b) => b.status !== "Void").length}
          </span>
          <span className="text-[11px] text-earthy-teak">
            {countIn("arriving")} arriving · {countIn("leaving")} leaving
          </span>
        </div>

        <div className="bg-white/95 border border-earthy-teak/15 rounded-xl p-3.5 sm:p-4">
          <span className="font-mono-label text-[10px] uppercase text-earthy-teak block">
            Guests &amp; Meals
          </span>
          <span className="font-editorial text-[26px] sm:text-[30px] text-roasted-tamarind leading-tight block mt-0.5">
            {dateGuestsCount}
          </span>
          <span className="text-[11px] text-earthy-teak">
            {dateGuestsCount > 0
              ? `${dateVegCount} Veg · ${dateNonVegCount} Non-Veg`
              : "No meals scheduled"}
          </span>
        </div>

        <div className="bg-white/95 border border-earthy-teak/15 rounded-xl p-3.5 sm:p-4">
          <span className="font-mono-label text-[10px] uppercase text-earthy-teak block">
            Rooms Booked
          </span>
          <span className="font-editorial text-[26px] sm:text-[30px] text-roasted-tamarind leading-tight block mt-0.5">
            {roomsBookedCount} / {unitCottages.length}
          </span>
          <span className="text-[11px] text-paddy-olive font-medium">
            {unitCottages.length - roomsBookedCount} Vacant
          </span>
        </div>

        <div className="bg-white/95 border border-earthy-teak/15 rounded-xl p-3.5 sm:p-4">
          <span className="font-mono-label text-[10px] uppercase text-earthy-teak block">
            Balance Due
          </span>
          <span
            className={`font-editorial text-[26px] sm:text-[30px] leading-tight block mt-0.5 tabular-nums ${
              dateBalanceDue > 0 ? "text-sunset-terracotta" : "text-paddy-olive"
            }`}
          >
            ₹{dateBalanceDue.toLocaleString("en-IN")}
          </span>
          <span className="text-[11px] text-earthy-teak">
            {dateBalanceDue > 0 ? "Pending collection" : "All settled"}
          </span>
        </div>
      </div>

      {/* Room Quick Status for Selected Date */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-2.5">
          <h2 className="font-mono-label text-[11px] uppercase tracking-[0.1em] text-earthy-teak font-semibold">
            Rooms on {formatShortDate(selectedDate)}
          </h2>
          <span className="text-[11px] text-earthy-teak">
            Tap room to view or book
          </span>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
          {rooms.map(({ room, state, booking: match, next }) => (
            <button
              key={room.id}
              type="button"
              onClick={() => {
                setEditingBooking(match ?? null);
                setDefaultCottageId(match ? undefined : room.id);
                setDrawerOpen(true);
              }}
              className={`flex flex-col justify-start p-3 rounded-xl border text-left transition-colors cursor-pointer ${ROOM_STYLE[state].tile}`}
            >
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <span className="text-[13px] font-semibold text-roasted-tamarind truncate">{room.name}</span>
                <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full shrink-0 ${ROOM_STYLE[state].pill}`}>
                  {ROOM_LABEL[state]}
                </span>
              </div>
              <p className="text-[12px] text-earthy-teak mt-1 truncate">{match ? match.guestName : "+ Tap to book"}</p>
              {next && <p className="text-[11px] text-earthy-teak truncate">Next: {next.guestName}</p>}
            </button>
          ))}
        </div>
      </div>

      {/* Bookings List for Selected Date */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-mono-label text-[11px] uppercase tracking-[0.1em] text-earthy-teak font-semibold">
            Bookings ({dateBookings.length})
          </h2>
          <button
            type="button"
            onClick={() => {
              setEditingBooking(null);
              setDefaultCottageId(undefined);
              setDrawerOpen(true);
            }}
            className="text-[12px] font-semibold text-sunset-terracotta hover:underline cursor-pointer flex items-center gap-1"
          >
            <span className="material-symbols-outlined text-[16px]">add</span>
            <span>Add for {formatShortDate(selectedDate)}</span>
          </button>
        </div>

        {dateBookings.length === 0 ? (
          <div className="bg-white/90 border border-dashed border-earthy-teak/25 rounded-2xl p-8 text-center">
            <span className="material-symbols-outlined text-[36px] text-earthy-teak/40">
              event_available
            </span>
            <h3 className="font-editorial text-[22px] text-roasted-tamarind mt-2">
              No bookings for {formatReadableDate(selectedDate)}
            </h3>
            <p className="text-[13px] text-earthy-teak mt-1 mb-4">
              All {unitCottages.length} rooms and day-picnic slots are open on this date.
            </p>
            <button
              type="button"
              onClick={() => {
                setEditingBooking(null);
                setDefaultCottageId(undefined);
                setDrawerOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-sunset-terracotta text-white text-[13px] font-semibold cursor-pointer hover:bg-primary transition-colors"
            >
              <span className="material-symbols-outlined text-[17px]">add</span>
              <span>New Booking for {formatShortDate(selectedDate)}</span>
            </button>
          </div>
        ) : (
          <div className="space-y-5">
          {grouped.map((group) => (
          <section key={group.key} aria-label={group.title}>
          <h3 className="text-[14px] font-semibold text-roasted-tamarind mb-2">
            {group.title} <span className="font-normal text-earthy-teak">({group.items.length})</span>
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {group.items.map((b) => {
              const isVoid = b.status === "Void";
              const overdue = isOverdue(b, now);
              const roleLabel = overdue
                ? `${howLong(now - new Date(`${leaveDate(b)}T${leaveTime(b)}:00`).getTime())} late`
                : group.key === "leaving"
                ? `By ${clock(leaveTime(b))}`
                : b.nights === 0
                ? "Day visit"
                : `${b.nights} ${b.nights === 1 ? "night" : "nights"}`;
              return (
                <div
                  key={b.id}
                  onClick={() => {
                    setEditingBooking(b);
                    setDefaultCottageId(undefined);
                    setDrawerOpen(true);
                  }}
                  className={`rounded-xl border p-4 transition-all cursor-pointer ${
                    isVoid
                      ? "bg-red-50/60 border-red-200/80 opacity-80"
                      : "bg-white border-earthy-teak/15 hover:border-sunset-terracotta/40 shadow-2xs"
                  }`}
                >
                  {/* Top Row: ID + Role + Status */}
                  <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-earthy-teak/10">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-mono-label text-[12px] font-semibold text-sunset-terracotta">
                        {b.ref}
                      </span>
                      <span className={`text-[11px] font-medium px-2 py-0.5 rounded-full ${
                          overdue ? "bg-error text-white" : "bg-sandstone-courtyard text-roasted-tamarind"
                        }`}>
                        {roleLabel}
                      </span>
                    </div>
                    <span
                      className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${statusPillClass(
                        b.status
                      )}`}
                    >
                      {b.status}
                    </span>
                  </div>

                  {/* Guest & Room Details */}
                  <div className="py-3 space-y-1.5">
                    <div className="flex items-baseline justify-between gap-2">
                      <h3
                        className={`text-[16px] font-semibold truncate ${
                          isVoid
                            ? "line-through text-earthy-teak"
                            : "text-roasted-tamarind"
                        }`}
                      >
                        {b.guestName}
                      </h3>
                      <span className="text-[12px] font-medium text-earthy-teak shrink-0">
                        {b.adults}A{b.children > 0 ? ` + ${b.children}C` : ""}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-earthy-teak">
                      <span>{b.phone}</span>
                      <span>·</span>
                      <span className="font-medium text-roasted-tamarind">
                        {b.cottageName}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-earthy-teak pt-0.5">
                      <span>
                        {b.packageName}
                        {b.nights > 0
                          ? ` (${formatShortDate(b.checkIn)}${
                              b.checkInTime ? ` ${b.checkInTime}` : ""
                            } → ${formatShortDate(b.checkOut)}${
                              b.checkOutTime ? ` ${b.checkOutTime}` : ""
                            })`
                          : b.checkInTime || b.checkOutTime
                          ? ` (${b.checkInTime || "09:00"}–${
                              b.checkOutTime || "18:00"
                            })`
                          : ""}
                      </span>
                      <span className="font-mono-label text-[11px]">
                        {b.mealLabel}
                      </span>
                    </div>
                  </div>

                  {/* Bottom Row: Amount + 1-Tap Actions */}
                  <div className="pt-2.5 border-t border-earthy-teak/10 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="text-[14px] font-semibold text-roasted-tamarind tabular-nums">
                        ₹{b.totalAmount.toLocaleString("en-IN")}
                      </span>
                      {b.balanceAmount > 0 && !isVoid ? (
                        <span className="ml-2 text-[12px] font-semibold text-sunset-terracotta tabular-nums">
                          Due: ₹{b.balanceAmount.toLocaleString("en-IN")}
                        </span>
                      ) : (
                        <span className="ml-2 text-[11px] text-paddy-olive font-medium">
                          {isVoid ? "Voided" : "Paid"}
                        </span>
                      )}
                    </div>

                    <div className="ml-auto flex flex-wrap items-center justify-end gap-1">
                      <button
                        type="button"
                        title="Edit booking"
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditingBooking(b);
                          setDefaultCottageId(undefined);
                          setDrawerOpen(true);
                        }}
                        className="w-8 h-8 rounded-lg hover:bg-sandstone-courtyard flex items-center justify-center text-roasted-tamarind cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-[18px]">
                          edit
                        </span>
                      </button>

                      <a
                        href={buildBookingReminderUrl(b)}
                        target="_blank"
                        rel="noopener noreferrer"
                        title="WhatsApp guest"
                        onClick={(e) => e.stopPropagation()}
                        className="w-8 h-8 rounded-lg hover:bg-emerald-50 flex items-center justify-center text-emerald-700"
                      >
                        <span className="material-symbols-outlined text-[18px]">
                          chat
                        </span>
                      </a>

                      {b.balanceAmount > 0 && !isVoid && (
                        <button
                          type="button"
                          disabled={stay.busyId === b.id}
                          title="Collect balance"
                          onClick={(e) => {
                            e.stopPropagation();
                            stay.collect(b);
                          }}
                          className="w-8 h-8 rounded-lg hover:bg-amber-50 flex items-center justify-center text-sunset-terracotta cursor-pointer disabled:opacity-50"
                        >
                          <span
                            className={`material-symbols-outlined text-[18px] ${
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
                        title={isVoid ? "Restore booking" : "Mark void"}
                        onClick={(e) => handleToggleVoid(e, b)}
                        className={`w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer disabled:opacity-50 ${
                          isVoid
                            ? "hover:bg-emerald-50 text-emerald-700"
                            : "hover:bg-red-50 text-red-700"
                        }`}
                      >
                        <span
                          className={`material-symbols-outlined text-[18px] ${
                            busyActionId === `void-${b.id}` ? "animate-spin" : ""
                          }`}
                        >
                          {busyActionId === `void-${b.id}`
                            ? "progress_activity"
                            : isVoid
                            ? "restore"
                            : "block"}
                        </span>
                      </button>
                      <StayButton booking={b} today={todayISO} actions={stay} className="ml-1" />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          </section>
          ))}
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
        defaultCheckIn={selectedDate}
        onSaved={handleSaved}
        onDeleted={handleDeleted}
      />
    </AdminShell>
  );
}
