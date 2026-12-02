"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import gsap from "gsap";
import type {
  Booking,
  Cottage,
  KitchenShiftState,
  PackageRate,
} from "@/lib/types";
import AdminShell from "./AdminShell";
import BookingDrawer from "./BookingDrawer";

interface OverviewClientProps {
  initialBookings: Booking[];
  cottages: Cottage[];
  packages: PackageRate[];
  initialKitchen: KitchenShiftState;
}

const WEEK_DAYS = [
  { date: "2026-11-30", label: "Mon 30" },
  { date: "2026-12-01", label: "Tue 01", isToday: true },
  { date: "2026-12-02", label: "Wed 02" },
  { date: "2026-12-03", label: "Thu 03" },
  { date: "2026-12-04", label: "Fri 04" },
  { date: "2026-12-05", label: "Sat 05" },
  { date: "2026-12-06", label: "Sun 06" },
];

export default function OverviewClient({
  initialBookings,
  cottages,
  packages,
  initialKitchen,
}: OverviewClientProps) {
  const [bookings, setBookings] = useState<Booking[]>(initialBookings);
  const [kitchen, setKitchen] = useState<KitchenShiftState>(initialKitchen);
  const [rangeTab, setRangeTab] = useState<"today" | "weekend" | "week">("today");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingBooking, setEditingBooking] = useState<Booking | null>(null);
  const [defaultCottageId, setDefaultCottageId] = useState<string | undefined>();
  const [defaultCheckIn, setDefaultCheckIn] = useState<string | undefined>();
  const [toast, setToast] = useState<string | null>(null);
  const overviewRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!overviewRef.current) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = gsap.context(() => {
      gsap.from(".gsap-admin-card", {
        y: 14,
        opacity: 0,
        duration: 0.45,
        stagger: 0.06,
        ease: "power2.out",
        clearProps: "transform",
      });
    }, overviewRef);
    return () => ctx.revert();
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  };

  // Dynamic KPIs
  const activeStays = bookings.filter((b) => b.status !== "Checked-Out");
  const totalAdults = activeStays.reduce((sum, b) => sum + b.adults, 0);
  const totalChildren = activeStays.reduce((sum, b) => sum + b.children, 0);
  const inHouseGuests = totalAdults + totalChildren;

  const occupiedCottageIds = new Set(
    activeStays
      .filter((b) => b.cottageId !== "buyout")
      .map((b) => b.cottageId)
  );
  const totalUnits = cottages.filter((c) => c.id !== "buyout").length;
  const occupancyPct = ((occupiedCottageIds.size / totalUnits) * 100).toFixed(1);

  const unsettledBookings = bookings.filter((b) => b.balanceAmount > 0);
  const totalBalanceDue = unsettledBookings.reduce(
    (sum, b) => sum + b.balanceAmount,
    0
  );

  const totalRevenue = bookings.reduce((sum, b) => sum + b.totalAmount, 0);

  // Kitchen meal tallies
  const vegPlates = activeStays
    .filter((b) => b.mealPlan === "veg")
    .reduce((sum, b) => sum + b.adults + b.children, 0);
  const nonVegPlates = activeStays
    .filter((b) => b.mealPlan === "mixed")
    .reduce((sum, b) => sum + b.adults + b.children, 0);

  const handleSavedBooking = (saved: Booking) => {
    setBookings((prev) => {
      const exists = prev.some((b) => b.id === saved.id);
      return exists
        ? prev.map((b) => (b.id === saved.id ? saved : b))
        : [saved, ...prev];
    });
    showToast(`Folio ${saved.ref} saved to ledger`);
  };

  const handleCollectBalance = async (booking: Booking) => {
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
      handleSavedBooking(data.booking);
      showToast(`Collected ₹${booking.balanceAmount.toLocaleString("en-IN")} from ${booking.guestName}`);
    }
  };

  const handleKitchenAction = async (patch: Partial<KitchenShiftState>, msg: string) => {
    const res = await fetch("/api/resort", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kitchen: patch }),
    });
    const data = await res.json();
    if (res.ok && data.kitchen) {
      setKitchen(data.kitchen);
      showToast(msg);
    }
  };

  const openNewForCell = (cottageId: string, date: string) => {
    setEditingBooking(null);
    setDefaultCottageId(cottageId);
    setDefaultCheckIn(date);
    setDrawerOpen(true);
  };

  const openEditBooking = (booking: Booking) => {
    setEditingBooking(booking);
    setDefaultCottageId(undefined);
    setDefaultCheckIn(undefined);
    setDrawerOpen(true);
  };

  return (
    <AdminShell
      liveGuestsCount={inHouseGuests}
      pageTitle="Operations"
      onNewBooking={() => {
        setEditingBooking(null);
        setDefaultCottageId(undefined);
        setDefaultCheckIn(undefined);
        setDrawerOpen(true);
      }}
    >
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 bg-inverse-surface text-inverse-on-surface px-4 py-3 rounded shadow-xl text-[13px]">
          <span className="material-symbols-outlined text-primary-fixed-dim text-[20px]">
            check_circle
          </span>
          <span>{toast}</span>
        </div>
      )}

      {/* Operational Sub-Header */}
      <div className="flex flex-col xl:flex-row xl:items-end justify-between pb-6 gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="font-mono-label text-[11px] uppercase tracking-wider text-primary font-semibold">
              Live Property Ledger
            </span>
            <span className="w-1 h-1 rounded-full bg-secondary-container" />
            <span className="font-mono-label text-[11px] text-secondary">
              Palghar Agri Zone #04
            </span>
          </div>
          <h1 className="text-[28px] sm:text-[30px] text-on-surface tracking-tight font-semibold">
            Palghar Retreat Overview
          </h1>
          <p className="text-[13px] text-secondary mt-0.5">
            Live Property Status • Tuesday, 01 December 2026 •{" "}
            <span className="text-on-surface font-medium">
              Clear Skies, 24°C • Sunset 5:48 PM
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex bg-surface-container-high rounded p-0.5 shadow-sm">
            {(["today", "weekend", "week"] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setRangeTab(tab)}
                className={`px-3 py-1.5 rounded font-mono-label text-[12px] transition-colors cursor-pointer ${
                  rangeTab === tab
                    ? "bg-surface-container-lowest text-on-surface font-semibold shadow-sm"
                    : "text-secondary hover:text-on-surface"
                }`}
              >
                {tab === "today"
                  ? "Today"
                  : tab === "weekend"
                  ? "This Weekend"
                  : "This Week"}
              </button>
            ))}
          </div>

          <a
            href="/api/bookings/export"
            className="flex items-center gap-1.5 px-3 py-2 bg-surface-container-lowest text-on-surface rounded text-[12px] hover:bg-surface-container-high transition-colors shadow-sm"
          >
            <span className="material-symbols-outlined text-[18px] text-secondary">
              download
            </span>
            <span>Export Ledger CSV</span>
          </a>

          <button
            type="button"
            onClick={() => {
              setEditingBooking(null);
              setDrawerOpen(true);
            }}
            className="flex items-center gap-1.5 bg-primary text-on-primary hover:bg-primary-container px-3.5 py-2 rounded text-[12px] font-medium transition-colors shadow-sm cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">
              add_circle
            </span>
            <span>+ New Booking</span>
          </button>
        </div>
      </div>

      {/* 4 High-Impact KPI Cards */}
      <div
        ref={overviewRef}
        className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5 mb-8"
      >
        <div className="gsap-admin-card bg-surface-container-lowest border border-black/8 rounded-xl p-5 flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div>
              <span className="font-mono-label text-[11px] uppercase tracking-wider text-secondary">
                Occupancy Roster
              </span>
              <div className="flex items-baseline gap-1.5 mt-1">
                <span className="text-[30px] font-bold text-on-surface tracking-tight">
                  {inHouseGuests}
                </span>
                <span className="text-[13px] text-secondary">Active Pax</span>
              </div>
            </div>
            <div className="w-10 h-10 rounded-full bg-surface-container-high flex items-center justify-center text-primary">
              <span className="material-symbols-outlined text-[20px]">
                groups
              </span>
            </div>
          </div>
          <div className="mt-4 pt-2 bg-surface-container-low/60 rounded p-2.5">
            <div className="flex justify-between items-center text-secondary text-[12px]">
              <span>Breakdown:</span>
              <span className="font-mono-label text-[11px] font-semibold text-on-surface">
                {totalAdults} Adults, {totalChildren} Children
              </span>
            </div>
            <div className="flex items-center gap-1.5 mt-1.5 text-primary font-medium text-[11px]">
              <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
              <span>{activeStays.length} active folios on estate</span>
            </div>
          </div>
        </div>

        <div className="bg-surface-container-lowest rounded-xl p-5 flex flex-col justify-between shadow-sm">
          <div className="flex items-start justify-between">
            <div>
              <span className="font-mono-label text-[11px] uppercase tracking-wider text-secondary">
                Cottage Occupancy
              </span>
              <div className="flex items-baseline gap-1.5 mt-1">
                <span className="text-[30px] font-bold text-on-surface tracking-tight">
                  {occupancyPct}%
                </span>
                <span className="font-mono-label text-[11px] text-secondary">
                  ({occupiedCottageIds.size} / {totalUnits} Active)
                </span>
              </div>
            </div>
            <div className="w-10 h-10 rounded-full bg-surface-container-high flex items-center justify-center text-primary">
              <span className="material-symbols-outlined text-[20px]">
                holiday_village
              </span>
            </div>
          </div>
          <div className="mt-4">
            <div className="flex justify-between font-mono-label text-[11px] mb-1.5 text-secondary">
              <span>Capacity utilization</span>
              <span className="text-on-surface font-semibold">
                {totalUnits - occupiedCottageIds.size} Vacant
              </span>
            </div>
            <div className="w-full bg-surface-container-high h-2 rounded-full overflow-hidden">
              <div
                className="bg-primary h-full rounded-full transition-all duration-500"
                style={{ width: `${occupancyPct}%` }}
              />
            </div>
            <div className="flex items-center justify-between mt-2 font-mono-label text-[11px] text-secondary">
              <span>Turnaround ready</span>
              <span className="text-primary font-medium">Check-in 1:00 PM</span>
            </div>
          </div>
        </div>

        <div className="bg-surface-container-lowest rounded-xl p-5 flex flex-col justify-between shadow-sm">
          <div className="flex items-start justify-between">
            <div>
              <span className="font-mono-label text-[11px] uppercase tracking-wider text-secondary">
                Unsettled Folios
              </span>
              <div className="flex items-baseline gap-1.5 mt-1">
                <span className="text-[30px] font-bold text-on-surface tracking-tight">
                  ₹{totalBalanceDue.toLocaleString("en-IN")}
                </span>
              </div>
            </div>
            <div className="w-10 h-10 rounded-full bg-tertiary-fixed flex items-center justify-center text-tertiary">
              <span className="material-symbols-outlined text-[20px]">
                pending_actions
              </span>
            </div>
          </div>
          <div className="mt-4 pt-2 bg-surface-container-low/60 rounded p-2.5">
            <div className="flex justify-between items-center text-[12px]">
              <span className="text-secondary">Pending collection:</span>
              <span className="font-mono-label text-[11px] font-semibold text-on-surface">
                {unsettledBookings.length} Folios
              </span>
            </div>
            <div className="inline-flex items-center gap-1 mt-1.5 px-2 py-0.5 rounded bg-tertiary-fixed text-tertiary font-medium text-[10px] uppercase">
              <span className="material-symbols-outlined text-[13px]">
                priority_high
              </span>
              <span>Collect at check-in</span>
            </div>
          </div>
        </div>

        <div className="bg-surface-container-lowest rounded-xl p-5 flex flex-col justify-between shadow-sm">
          <div className="flex items-start justify-between">
            <div>
              <span className="font-mono-label text-[11px] uppercase tracking-wider text-secondary">
                Dec 2026 Ledger
              </span>
              <div className="flex items-baseline gap-1.5 mt-1">
                <span className="text-[30px] font-bold text-on-surface tracking-tight">
                  ₹{totalRevenue.toLocaleString("en-IN")}
                </span>
              </div>
            </div>
            <div className="w-10 h-10 rounded-full bg-surface-container-high flex items-center justify-center text-primary">
              <span className="material-symbols-outlined text-[20px]">
                trending_up
              </span>
            </div>
          </div>
          <div className="mt-4 flex items-end justify-between">
            <div>
              <span className="inline-flex items-center text-primary font-medium font-mono-label text-[11px] bg-primary-fixed/40 px-1.5 py-0.5 rounded">
                +22% vs Nov
              </span>
              <p className="text-[12px] text-secondary mt-1">
                On-track for record month
              </p>
            </div>
            <svg
              className="w-20 h-7 text-primary"
              fill="none"
              viewBox="0 0 80 28"
            >
              <path
                d="M0 24L12 20L25 22L38 15L52 17L64 8L78 2"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
              />
              <path
                d="M0 24L12 20L25 22L38 15L52 17L64 8L78 2V28H0V24Z"
                fill="currentColor"
                fillOpacity="0.08"
              />
            </svg>
          </div>
        </div>
      </div>

      {/* 7-Day Estate Allocation & Reservation Matrix */}
      <div className="bg-surface-container-lowest rounded-xl shadow-sm overflow-hidden mb-8">
        <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded bg-primary/10 flex items-center justify-center text-primary">
              <span className="material-symbols-outlined text-[20px]">
                calendar_view_week
              </span>
            </div>
            <div>
              <h2 className="text-[17px] text-on-surface font-semibold">
                Estate Allocation &amp; Reservation Matrix
              </h2>
              <p className="text-[12px] text-secondary">
                Click any booking pill to inspect or click an empty date cell to
                book
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-3 font-mono-label text-[11px] text-secondary">
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded bg-emerald-700" />
                Confirmed / In
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded bg-amber-600" />
                Due Today
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded bg-sky-700" />
                Day Picnic
              </span>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse min-w-[920px] text-left">
            <thead>
              <tr className="bg-surface-container text-secondary font-mono-label text-[11px] tracking-wide uppercase">
                <th className="py-2.5 px-4 w-[240px] font-semibold text-on-surface">
                  Accommodations / Units
                </th>
                {WEEK_DAYS.map((day) => (
                  <th
                    key={day.date}
                    className={`py-2.5 px-2 text-center w-[100px] ${
                      day.isToday ? "bg-primary/10 text-primary font-bold" : ""
                    }`}
                  >
                    {day.isToday && (
                      <span className="inline-block px-1.5 py-0.5 rounded bg-primary text-on-primary text-[9px] leading-tight mb-0.5">
                        TODAY
                      </span>
                    )}
                    <div>{day.label}</div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="text-[12px] divide-y divide-surface-container">
              {cottages.map((cot) => {
                const cotBookings = bookings.filter(
                  (b) => b.cottageId === cot.id && b.status !== "Checked-Out"
                );
                return (
                  <tr
                    key={cot.id}
                    className="hover:bg-surface-bright transition-colors"
                  >
                    <td className="py-2.5 px-4">
                      <div className="font-medium text-on-surface">
                        {cot.name}
                      </div>
                      <div className="font-mono-label text-[11px] text-secondary">
                        {cot.subtitle}
                      </div>
                    </td>
                    {WEEK_DAYS.map((day) => {
                      const match = cotBookings.find(
                        (b) =>
                          day.date >= b.checkIn &&
                          (b.nights === 0
                            ? day.date === b.checkIn
                            : day.date < b.checkOut)
                      );
                      if (!match) {
                        return (
                          <td
                            key={day.date}
                            onClick={() => openNewForCell(cot.id, day.date)}
                            title={`Book ${cot.name} on ${day.label}`}
                            className={`py-2 px-1 text-center cursor-pointer hover:bg-primary/10 transition-colors ${
                              day.isToday ? "bg-primary/5" : ""
                            }`}
                          >
                            <span className="text-secondary/40 font-mono-label text-[11px]">
                              -
                            </span>
                          </td>
                        );
                      }

                      const colorClass =
                        match.packageId === "day"
                          ? "bg-sky-700 text-white"
                          : match.balanceAmount > 0
                          ? "bg-amber-600 text-white"
                          : "bg-emerald-800 text-white";

                      return (
                        <td
                          key={day.date}
                          onClick={() => openEditBooking(match)}
                          className={`py-1.5 px-1 cursor-pointer ${
                            day.isToday ? "bg-primary/5" : ""
                          }`}
                        >
                          <div
                            className={`${colorClass} rounded px-2 py-1 shadow-sm hover:opacity-90 transition-opacity`}
                          >
                            <div className="font-mono-label text-[10px] font-semibold truncate">
                              {match.guestName}
                            </div>
                            <div className="font-mono-label text-[9px] opacity-90 truncate">
                              {match.adults + match.children} Pax •{" "}
                              {match.balanceAmount > 0
                                ? `Due ₹${match.balanceAmount}`
                                : "Paid"}
                            </div>
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="px-5 py-2.5 bg-surface-container flex flex-wrap items-center justify-between text-secondary font-mono-label text-[11px]">
          <div className="flex items-center gap-1.5">
            <span className="material-symbols-outlined text-[16px] text-primary">
              verified
            </span>
            <span>
              No overlaps detected. Double-booking lockdown active on all
              channels.
            </span>
          </div>
          <span>Standard Estate Check-in: 1:00 PM • Check-out: 11:00 AM</span>
        </div>
      </div>

      {/* Bottom Split: Chulha Kitchen & Check-in Queue */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Chulha Hearth Count */}
        <div className="lg:col-span-7 bg-surface-container-lowest rounded-xl shadow-sm p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-4">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded bg-primary-fixed/40 flex items-center justify-center text-primary">
                  <span className="material-symbols-outlined text-[20px]">
                    soup_kitchen
                  </span>
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-[17px] text-on-surface font-semibold">
                      Today&apos;s Chulha Hearth Count
                    </h3>
                    <span className="px-2 py-0.5 bg-primary/10 text-primary rounded font-mono-label text-[10px] uppercase font-semibold">
                      {kitchen.shiftPrepared ? "Shift Prepared" : "Lunch & Dinner Prep"}
                    </span>
                  </div>
                  <p className="text-[12px] text-secondary">
                    Earthen firewood hearth • Farm-to-table organic meal tally
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 my-3">
              <div className="bg-surface-container-low rounded p-4">
                <div className="flex items-center justify-between">
                  <span className="font-mono-label text-[11px] text-emerald-800 font-semibold uppercase flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-600" />
                    Pure Veg Meals
                  </span>
                  <span className="text-[22px] font-bold text-on-surface">
                    {vegPlates}{" "}
                    <span className="text-[12px] text-secondary font-normal">
                      Plates
                    </span>
                  </span>
                </div>
                <p className="text-[12px] text-on-surface font-medium mt-2">
                  Jowar Bhakri, Pithla, Methi Thepla, Farm Dal, Organic Salad
                </p>
              </div>

              <div className="bg-surface-container-low rounded p-4">
                <div className="flex items-center justify-between">
                  <span className="font-mono-label text-[11px] text-primary font-semibold uppercase flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-primary" />
                    Village Chicken (Gavran)
                  </span>
                  <span className="text-[22px] font-bold text-on-surface">
                    {nonVegPlates}{" "}
                    <span className="text-[12px] text-secondary font-normal">
                      Plates
                    </span>
                  </span>
                </div>
                <p className="text-[12px] text-on-surface font-medium mt-2">
                  Palghar Gavran Sukka Chicken, Fresh Bhakri, Earthen Rassa
                </p>
              </div>
            </div>

            <div className="space-y-2.5 my-3">
              <div className="flex items-start gap-2.5 p-2.5 rounded bg-amber-50/70">
                <span className="material-symbols-outlined text-amber-700 text-[18px] shrink-0 mt-0.5">
                  room_service
                </span>
                <div>
                  <span className="font-mono-label text-[11px] font-semibold text-amber-900 uppercase">
                    Special Dietary Requests:
                  </span>
                  <p className="text-[12px] text-amber-950 font-medium">
                    2 Jain Meals (No onion / garlic • Cottage 02), 4 Kids Mild
                    Khichdi (Non-spicy • Cottage 06)
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between p-2.5 rounded bg-surface-container-low">
                <div className="flex items-center gap-2.5">
                  <span className="material-symbols-outlined text-primary text-[18px]">
                    local_cafe
                  </span>
                  <span className="text-[12px]">
                    <strong className="font-mono-label text-[11px]">
                      Evening Chulha Chai:
                    </strong>{" "}
                    <span className="text-secondary">
                      {inHouseGuests} Kulhad Chai batches scheduled for 5:30 PM
                      Sunset Gazebo
                    </span>
                  </span>
                </div>
                <span className="font-mono-label text-[11px] text-primary font-medium shrink-0">
                  On Schedule
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-3">
            <span className="font-mono-label text-[11px] text-secondary">
              Chef-in-Charge: {kitchen.chefInCharge}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  window.print();
                  handleKitchenAction(
                    { lastPrintedAt: new Date().toISOString() },
                    "Kitchen chit sent to printer"
                  );
                }}
                className="px-3 py-1.5 rounded text-[12px] bg-surface-container-high hover:bg-surface-container text-on-surface transition-colors cursor-pointer"
              >
                Print Kitchen Chit
              </button>
              <button
                type="button"
                onClick={() =>
                  handleKitchenAction(
                    { shiftPrepared: !kitchen.shiftPrepared },
                    kitchen.shiftPrepared
                      ? "Shift reset to active prep"
                      : "Chulha shift marked prepared!"
                  )
                }
                className="px-3 py-1.5 rounded text-[12px] bg-primary text-on-primary hover:bg-primary-container transition-colors font-medium cursor-pointer"
              >
                {kitchen.shiftPrepared ? "Shift Prepared ✓" : "Mark Shift Prepared"}
              </button>
            </div>
          </div>
        </div>

        {/* Today's Check-in Queue */}
        <div className="lg:col-span-5 bg-surface-container-lowest rounded-xl shadow-sm p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded bg-surface-container-high flex items-center justify-center text-primary">
                  <span className="material-symbols-outlined text-[20px]">
                    badge
                  </span>
                </div>
                <div>
                  <h3 className="text-[17px] text-on-surface font-semibold">
                    Today&apos;s Check-in Queue
                  </h3>
                  <p className="text-[12px] text-secondary">
                    Guest identification &amp; balance ledger settlement
                  </p>
                </div>
              </div>
              <span className="font-mono-label text-[11px] px-2 py-0.5 rounded bg-surface-container text-secondary font-medium">
                {bookings.slice(0, 4).length} Active
              </span>
            </div>

            <div className="space-y-2.5 my-2">
              {bookings.slice(0, 4).map((b) => (
                <div
                  key={b.id}
                  className="p-3 rounded bg-surface-container-low flex items-center justify-between gap-2"
                >
                  <div
                    className="min-w-0 cursor-pointer"
                    onClick={() => openEditBooking(b)}
                  >
                    <div className="flex items-center gap-1.5">
                      <span className="text-[13px] font-semibold text-on-surface truncate hover:text-primary">
                        {b.guestName}
                      </span>
                      <span className="font-mono-label text-[10px] px-1.5 py-0.5 bg-surface-container-highest rounded text-secondary">
                        {b.ref}
                      </span>
                    </div>
                    <p className="text-[12px] text-secondary truncate">
                      {b.adults + b.children} Guests • {b.cottageName}
                    </p>
                  </div>

                  <div className="text-right shrink-0">
                    {b.balanceAmount > 0 ? (
                      <>
                        <span className="font-mono-label text-[11px] text-amber-700 font-semibold block">
                          ₹{b.balanceAmount.toLocaleString("en-IN")} Due
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCollectBalance(b)}
                          className="font-mono-label text-[10px] text-primary hover:underline font-semibold cursor-pointer"
                        >
                          Collect Cash/UPI
                        </button>
                      </>
                    ) : (
                      <>
                        <span className="font-mono-label text-[11px] text-emerald-800 font-semibold block">
                          ₹0 Due
                        </span>
                        <span className="font-mono-label text-[10px] text-secondary">
                          {b.paymentMethod}
                        </span>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-4 flex items-center justify-between">
            <button
              type="button"
              onClick={() => {
                setEditingBooking(bookings[0] || null);
                setDrawerOpen(true);
              }}
              className="flex items-center gap-1 text-[12px] text-primary font-medium hover:underline cursor-pointer"
            >
              <span className="material-symbols-outlined text-[16px]">
                qr_code_scanner
              </span>
              <span>Scan Guest ID Card</span>
            </button>
            <Link
              href="/admin/bookings"
              className="px-3.5 py-1.5 rounded text-[12px] bg-surface-container-high hover:bg-surface-container text-on-surface transition-colors font-medium"
            >
              View Guest Directory
            </Link>
          </div>
        </div>
      </div>

      <BookingDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        booking={editingBooking}
        cottages={cottages}
        packages={packages}
        defaultCottageId={defaultCottageId}
        defaultCheckIn={defaultCheckIn}
        onSaved={handleSavedBooking}
      />
    </AdminShell>
  );
}
