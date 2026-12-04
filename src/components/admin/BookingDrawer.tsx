"use client";

import { useState, useEffect } from "react";
import { addBooking, deleteBooking, readDb, updateBooking } from "@/lib/store";
import { buildBookingReminderUrl } from "@/lib/whatsapp";

function addDaysLocal(iso: string, days: number): string {
  const dt = new Date(`${iso}T12:00:00`);
  dt.setDate(dt.getDate() + days);
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, "0");
  const d = String(dt.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function getOccupiedCottageIdsForRange(
  allBookings: Booking[],
  cottages: Cottage[],
  checkIn: string,
  checkOut: string,
  isDayVisit: boolean,
  excludeBookingId?: string
): Set<string> {
  const occ = new Set<string>();
  const effectiveOut = isDayVisit || checkOut <= checkIn ? addDaysLocal(checkIn, 1) : checkOut;

  for (const b of allBookings) {
    if (b.id === excludeBookingId) continue;
    if (b.status === "Void" || b.status === "Checked-Out") continue;

    const bOut =
      b.packageId === "day" || b.nights === 0 || b.checkOut <= b.checkIn
        ? addDaysLocal(b.checkIn, 1)
        : b.checkOut;

    const overlaps = b.checkIn < effectiveOut && checkIn < bOut;
    if (!overlaps) continue;

    if (b.packageId === "buyout" || b.cottageId === "buyout") {
      cottages.forEach((c) => occ.add(c.id));
    } else {
      const ids =
        b.cottageIds && b.cottageIds.length > 0 ? b.cottageIds : [b.cottageId];
      ids.forEach((id) => occ.add(id));
    }
  }
  return occ;
}
import type {
  Booking,
  BookingStatus,
  Cottage,
  PackageId,
  PackageRate,
} from "@/lib/types";

interface BookingDrawerProps {
  open: boolean;
  onClose: () => void;
  booking: Booking | null;
  cottages: Cottage[];
  packages: PackageRate[];
  occupiedCottageIds?: Set<string>;
  defaultCottageId?: string;
  defaultCheckIn?: string;
  onSaved: (saved: Booking) => void;
  onDeleted?: (id: string) => void;
}

export default function BookingDrawer({
  open,
  onClose,
  booking,
  cottages,
  packages,
  occupiedCottageIds,
  defaultCottageId,
  defaultCheckIn,
  onSaved,
  onDeleted,
}: BookingDrawerProps) {
  const [guestName, setGuestName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [city, setCity] = useState("Mumbai, Maharashtra");
  const [packageId, setPackageId] = useState<PackageId>("overnight");
  const [selectedCottageIds, setSelectedCottageIds] = useState<string[]>([
    "cot-04",
  ]);
  const [checkIn, setCheckIn] = useState("2026-12-01");
  const [checkOut, setCheckOut] = useState("2026-12-02");
  const [adults, setAdults] = useState(2);
  const [children, setChildren] = useState(0);
  const [vegCount, setVegCount] = useState(2);
  const [nonVegCount, setNonVegCount] = useState(0);
  const [idVerified, setIdVerified] = useState(true);
  const [idType, setIdType] = useState("Aadhaar Card");
  const [idNumber, setIdNumber] = useState("");
  const [paidAmount, setPaidAmount] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState("UPI / GPay");
  const [status, setStatus] = useState<BookingStatus>("Confirmed");
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    setConfirmDelete(false);
    if (booking) {
      setGuestName(booking.guestName);
      setPhone(booking.phone);
      setEmail(booking.email);
      setCity(booking.city);
      setPackageId(booking.packageId);
      setSelectedCottageIds(
        booking.cottageIds && booking.cottageIds.length > 0
          ? booking.cottageIds
          : [booking.cottageId]
      );
      setCheckIn(booking.checkIn);
      setCheckOut(booking.checkOut);
      setAdults(booking.adults);
      setChildren(booking.children);
      const totalPax = booking.adults + booking.children;
      if (
        typeof booking.vegCount === "number" &&
        typeof booking.nonVegCount === "number"
      ) {
        setVegCount(booking.vegCount);
        setNonVegCount(booking.nonVegCount);
      } else if (booking.mealPlan === "veg") {
        setVegCount(totalPax);
        setNonVegCount(0);
      } else {
        setVegCount(0);
        setNonVegCount(totalPax);
      }
      setIdVerified(booking.idVerified);
      setIdType(booking.idType || "Aadhaar Card");
      setIdNumber(booking.idNumber || "");
      setPaidAmount(booking.paidAmount);
      setPaymentMethod(booking.paymentMethod);
      setStatus(booking.status);
    } else {
      setGuestName("");
      setPhone("+91 ");
      setEmail("");
      setCity("Mumbai, Maharashtra");
      setPackageId("overnight");
      const ci = defaultCheckIn || "2026-12-01";
      const co = addDaysLocal(ci, 1);
      setCheckIn(ci);
      setCheckOut(co);
      const occ = getOccupiedCottageIdsForRange(
        readDb().bookings,
        cottages,
        ci,
        co,
        false
      );
      const preferred =
        defaultCottageId && !occ.has(defaultCottageId)
          ? defaultCottageId
          : cottages.find((c) => !occ.has(c.id))?.id;
      setSelectedCottageIds(preferred ? [preferred] : []);
      setAdults(2);
      setChildren(0);
      setVegCount(1);
      setNonVegCount(1);
      setIdVerified(false);
      setIdType("Aadhaar Card");
      setIdNumber("");
      setPaidAmount(3000);
      setPaymentMethod("UPI / GPay");
      setStatus("Confirmed");
    }
  }, [booking, defaultCottageId, defaultCheckIn, open]);

  useEffect(() => {
    if (!open || booking) return;
    const occ = getOccupiedCottageIdsForRange(
      readDb().bookings,
      cottages,
      checkIn,
      checkOut,
      packageId === "day"
    );
    setSelectedCottageIds((prev) => {
      const stillFree = prev.filter((id) => !occ.has(id));
      if (stillFree.length === prev.length && stillFree.length > 0) return prev;
      if (stillFree.length > 0) return stillFree;
      const fallback = cottages.find((c) => !occ.has(c.id))?.id;
      return fallback ? [fallback] : [];
    });
  }, [open, booking, checkIn, checkOut, packageId, cottages]);

  if (!open) return null;

  const dateOccupiedIds = getOccupiedCottageIdsForRange(
    readDb().bookings,
    cottages,
    checkIn,
    checkOut,
    packageId === "day",
    booking?.id
  );

  const selectedPkg = packages.find((p) => p.id === packageId) || packages[0];
  const selectedCottages = cottages.filter((c) =>
    selectedCottageIds.includes(c.id)
  );
  const primaryCottage = selectedCottages[0] || cottages[0];
  const combinedCottageName =
    selectedCottages.length > 0
      ? selectedCottages.map((c) => c.name.split(":")[0]).join(", ")
      : primaryCottage.name;

  const toggleCottage = (id: string) => {
    if (dateOccupiedIds.has(id) && !selectedCottageIds.includes(id)) return;
    setSelectedCottageIds((prev) => {
      if (prev.includes(id)) {
        return prev.length > 1 ? prev.filter((item) => item !== id) : prev;
      }
      return [...prev, id];
    });
  };

  const nights =
    packageId === "day"
      ? 0
      : Math.max(
          1,
          Math.round(
            (new Date(checkOut + "T00:00:00").getTime() -
              new Date(checkIn + "T00:00:00").getTime()) /
              86400000
          )
        );

  const perNightTotal =
    packageId === "buyout"
      ? selectedPkg.weekdayTariff
      : adults * (selectedPkg.adultBase + selectedPkg.acAddon) +
        children * selectedPkg.childBase +
        nonVegCount * selectedPkg.mealAddon;
  const totalAmount =
    packageId === "day" ? perNightTotal : perNightTotal * Math.max(1, nights);
  const balanceAmount = Math.max(0, totalAmount - paidAmount);

  const mealPlan = nonVegCount > 0 ? "mixed" : "veg";
  const mealLabel =
    vegCount > 0 && nonVegCount > 0
      ? `${vegCount} Veg, ${nonVegCount} Non-Veg`
      : nonVegCount > 0
      ? `${nonVegCount} Non-Veg`
      : `${vegCount} Pure Veg`;

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload: Omit<Booking, "id" | "ref" | "createdAt"> = {
        source: booking?.source || "Walk-in Direct",
        guestName: guestName.trim() || "Walk-in Guest",
        phone: phone.trim(),
        email: email.trim(),
        city: city.trim(),
        packageId,
        packageName: selectedPkg.name,
        cottageId: primaryCottage.id,
        cottageIds: selectedCottageIds,
        cottageName: combinedCottageName,
        isAC: selectedCottages.some((c) => c.isAC),
        checkIn,
        checkOut: packageId === "day" ? checkIn : checkOut,
        nights,
        adults,
        children,
        mealPlan: mealPlan as Booking["mealPlan"],
        vegCount,
        nonVegCount,
        mealLabel,
        totalAmount,
        paidAmount,
        balanceAmount,
        paymentMethod,
        paymentRef: booking?.paymentRef || "",
        status,
        idVerified,
        idType,
        idNumber: idNumber.trim(),
      };

      const saved = booking
        ? updateBooking(booking.id, payload)
        : addBooking(payload);
      if (saved) {
        onSaved(saved);
        onClose();
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <div
        className="fixed inset-0 bg-inverse-surface/40 backdrop-blur-[1.5px] z-50 transition-opacity"
        onClick={onClose}
      />

      <form
        onSubmit={handleSave}
        className="fixed top-0 right-0 bottom-0 w-full sm:w-[520px] bg-surface-container-lowest shadow-2xl z-50 flex flex-col justify-between overflow-hidden border-l border-surface-container-high"
      >
        {/* Header */}
        <div className="p-4 sm:p-5 bg-surface-container-low flex items-start justify-between border-b border-surface-container-high">
          <div>
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-primary text-[20px]">
                how_to_reg
              </span>
              <h2 className="text-[17px] font-semibold text-on-surface">
                {booking ? `Edit Booking ${booking.ref}` : "Add New Booking"}
              </h2>
            </div>
            <p className="text-[12px] text-on-surface-variant mt-0.5">
              Select rooms, veg/non-veg plates, and guest details
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded text-secondary hover:text-on-surface hover:bg-surface-container cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-6">
          {/* 1. Guest Info */}
          <div>
            <div className="flex items-center gap-1.5 font-mono-label text-[11px] uppercase tracking-wider text-secondary font-semibold mb-2.5">
              <span className="material-symbols-outlined text-[15px]">
                person
              </span>
              <span>1. Guest Details</span>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="col-span-2">
                <label className="block font-mono-label text-[11px] text-on-surface-variant mb-1">
                  Full Name *
                </label>
                <input
                  required
                  type="text"
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  placeholder="Ananya Deshmukh"
                  className="w-full px-3 py-2 bg-surface-container-lowest text-on-surface text-[13px] rounded-lg border border-surface-container-high focus:border-primary outline-none"
                />
              </div>
              <div>
                <label className="block font-mono-label text-[11px] text-on-surface-variant mb-1">
                  WhatsApp Mobile *
                </label>
                <input
                  required
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98201 44512"
                  className="w-full px-3 py-2 bg-surface-container-lowest text-on-surface text-[13px] rounded-lg border border-surface-container-high focus:border-primary outline-none"
                />
              </div>
              <div>
                <label className="block font-mono-label text-[11px] text-on-surface-variant mb-1">
                  City
                </label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full px-3 py-2 bg-surface-container-lowest text-on-surface text-[13px] rounded-lg border border-surface-container-high focus:border-primary outline-none"
                />
              </div>
            </div>
          </div>

          {/* 2. Package & Multi-Room Selection */}
          <div className="pt-4 border-t border-surface-container-high">
            <div className="flex items-center gap-1.5 font-mono-label text-[11px] uppercase tracking-wider text-secondary font-semibold mb-2.5">
              <span className="material-symbols-outlined text-[15px]">
                cottage
              </span>
              <span>2. Package &amp; Rooms</span>
            </div>

            <div className="mb-3.5">
              <label
                htmlFor="drawer-pkg-select"
                className="block font-mono-label text-[11px] text-on-surface-variant mb-1"
              >
                Package
              </label>
              <select
                id="drawer-pkg-select"
                value={packageId}
                onChange={(e) => setPackageId(e.target.value as PackageId)}
                className="w-full px-3 py-2 bg-surface-container-lowest rounded-lg border border-surface-container-high text-[13px] font-medium text-on-surface focus:border-primary outline-none"
              >
                {packages.map((pkg) => (
                  <option key={pkg.id} value={pkg.id}>
                    {pkg.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Multi-Room Selector */}
            <div className="mb-3.5">
              <div className="flex items-center justify-between mb-1.5">
                <label className="font-mono-label text-[11px] text-on-surface-variant">
                  Select Rooms ({selectedCottageIds.length} selected)
                </label>
                <span className="font-mono-label text-[10px] text-secondary">
                  Tap to select multiple
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {cottages.map((c) => {
                  const selected = selectedCottageIds.includes(c.id);
                  const isOcc = dateOccupiedIds.has(c.id);
                  const blocked = isOcc && !selected;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      disabled={blocked}
                      onClick={() => toggleCottage(c.id)}
                      className={`p-2 rounded-lg border text-left transition-colors flex items-center justify-between gap-1.5 ${
                        selected
                          ? "bg-starlit-banyan-night text-warm-khadi-ivory border-starlit-banyan-night cursor-pointer"
                          : blocked
                          ? "bg-stone-100 border-stone-200 text-stone-400 cursor-not-allowed opacity-70"
                          : "bg-white border-surface-container-high text-on-surface hover:border-outline cursor-pointer"
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-[11px] font-semibold truncate">
                          {c.name.split(":")[0]}
                        </div>
                        <div
                          className={`font-mono-label text-[9px] truncate ${
                            selected
                              ? "text-marigold-dusk"
                              : isOcc
                              ? "text-amber-700"
                              : "text-paddy-olive"
                          }`}
                        >
                          {c.isAC ? "AC" : "Non-AC"} ·{" "}
                          {isOcc ? "Occupied" : "Vacant"}
                        </div>
                      </div>
                      <span className="material-symbols-outlined text-[16px] shrink-0">
                        {selected
                          ? "check_box"
                          : blocked
                          ? "block"
                          : "check_box_outline_blank"}
                      </span>
                    </button>
                  );
                })}
              </div>
              {selectedCottageIds.length === 0 && (
                <p className="text-[11px] text-error font-medium mt-1.5">
                  All rooms are occupied on the selected dates. Choose another date.
                </p>
              )}
            </div>

            {/* Dates */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-3.5">
              <div className="min-w-0">
                <label className="block font-mono-label text-[11px] text-on-surface-variant mb-1 truncate">
                  Check-in
                </label>
                <div className="relative">
                  <input
                    type="date"
                    value={checkIn}
                    onChange={(e) => setCheckIn(e.target.value)}
                    className="date-input-clean w-full min-w-0 max-w-full h-10 pl-3 pr-9 appearance-none bg-surface-container-lowest rounded-lg border border-surface-container-high font-mono-label text-[13px] text-roasted-tamarind"
                  />
                  <button
                    type="button"
                    tabIndex={-1}
                    aria-label="Open check-in calendar"
                    onClick={(e) => {
                      const input = e.currentTarget
                        .previousElementSibling as HTMLInputElement | null;
                      input?.focus();
                      input?.showPicker?.();
                    }}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-earthy-teak hover:text-roasted-tamarind cursor-pointer flex items-center"
                  >
                    <span className="material-symbols-outlined text-[16px]">
                      calendar_today
                    </span>
                  </button>
                </div>
              </div>
              <div className="min-w-0">
                <label className="block font-mono-label text-[11px] text-on-surface-variant mb-1 truncate">
                  Check-out ({nights} {nights === 1 ? "Night" : "Nights"})
                </label>
                <div className="relative">
                  <input
                    type="date"
                    value={checkOut}
                    disabled={packageId === "day"}
                    onChange={(e) => setCheckOut(e.target.value)}
                    className="date-input-clean w-full min-w-0 max-w-full h-10 pl-3 pr-9 appearance-none bg-surface-container-lowest rounded-lg border border-surface-container-high font-mono-label text-[13px] text-roasted-tamarind disabled:opacity-50"
                  />
                  <button
                    type="button"
                    tabIndex={-1}
                    disabled={packageId === "day"}
                    aria-label="Open check-out calendar"
                    onClick={(e) => {
                      const input = e.currentTarget
                        .previousElementSibling as HTMLInputElement | null;
                      input?.focus();
                      input?.showPicker?.();
                    }}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-earthy-teak hover:text-roasted-tamarind cursor-pointer flex items-center disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <span className="material-symbols-outlined text-[16px]">
                      calendar_today
                    </span>
                  </button>
                </div>
              </div>
            </div>

            {/* Adults & Children Steppers */}
            <div className="grid grid-cols-2 gap-2.5 mb-3.5">
              <div className="bg-surface-container-low p-2.5 rounded-lg flex items-center justify-between">
                <div>
                  <span className="font-mono-label text-[10px] text-secondary uppercase block">
                    Adults
                  </span>
                  <span className="text-[11px] text-on-surface-variant">
                    12+ yrs
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setAdults((a) => Math.max(1, a - 1))}
                    className="w-7 h-7 rounded bg-white flex items-center justify-center hover:bg-surface-container cursor-pointer font-semibold"
                  >
                    -
                  </button>
                  <span className="font-mono-label text-[13px] font-semibold w-5 text-center">
                    {adults}
                  </span>
                  <button
                    type="button"
                    onClick={() => setAdults((a) => Math.min(50, a + 1))}
                    className="w-7 h-7 rounded bg-white flex items-center justify-center hover:bg-surface-container cursor-pointer font-semibold"
                  >
                    +
                  </button>
                </div>
              </div>

              <div className="bg-surface-container-low p-2.5 rounded-lg flex items-center justify-between">
                <div>
                  <span className="font-mono-label text-[10px] text-secondary uppercase block">
                    Children
                  </span>
                  <span className="text-[11px] text-on-surface-variant">
                    5–11 yrs
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setChildren((c) => Math.max(0, c - 1))}
                    className="w-7 h-7 rounded bg-white flex items-center justify-center hover:bg-surface-container cursor-pointer font-semibold"
                  >
                    -
                  </button>
                  <span className="font-mono-label text-[13px] font-semibold w-5 text-center">
                    {children}
                  </span>
                  <button
                    type="button"
                    onClick={() => setChildren((c) => Math.min(30, c + 1))}
                    className="w-7 h-7 rounded bg-white flex items-center justify-center hover:bg-surface-container cursor-pointer font-semibold"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>

            {/* Veg & Non-Veg Split Steppers */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="font-mono-label text-[11px] text-on-surface-variant">
                  Chulha Meal Split (Veg / Non-Veg)
                </label>
                <span className="font-mono-label text-[10px] text-paddy-olive font-semibold">
                  {mealLabel}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div className="bg-emerald-50/70 border border-emerald-200 p-2.5 rounded-lg flex items-center justify-between">
                  <span className="font-mono-label text-[11px] text-emerald-900 uppercase font-semibold">
                    Veg
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setVegCount((v) => Math.max(0, v - 1))}
                      className="w-7 h-7 rounded bg-white flex items-center justify-center cursor-pointer font-semibold"
                    >
                      -
                    </button>
                    <span className="font-mono-label text-[13px] font-semibold w-5 text-center">
                      {vegCount}
                    </span>
                    <button
                      type="button"
                      onClick={() => setVegCount((v) => Math.min(60, v + 1))}
                      className="w-7 h-7 rounded bg-white flex items-center justify-center cursor-pointer font-semibold"
                    >
                      +
                    </button>
                  </div>
                </div>

                <div className="bg-amber-50/70 border border-amber-200 p-2.5 rounded-lg flex items-center justify-between">
                  <span className="font-mono-label text-[11px] text-amber-900 uppercase font-semibold">
                    Non-Veg
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setNonVegCount((n) => Math.max(0, n - 1))}
                      className="w-7 h-7 rounded bg-white flex items-center justify-center cursor-pointer font-semibold"
                    >
                      -
                    </button>
                    <span className="font-mono-label text-[13px] font-semibold w-5 text-center">
                      {nonVegCount}
                    </span>
                    <button
                      type="button"
                      onClick={() => setNonVegCount((n) => Math.min(60, n + 1))}
                      className="w-7 h-7 rounded bg-white flex items-center justify-center cursor-pointer font-semibold"
                    >
                      +
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 3. ID Verification */}
          <div className="pt-4 border-t border-surface-container-high">
            <div className="flex items-center gap-1.5 font-mono-label text-[11px] uppercase tracking-wider text-secondary font-semibold mb-2.5">
              <span className="material-symbols-outlined text-[15px]">
                badge
              </span>
              <span>3. ID Verification</span>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block font-mono-label text-[11px] text-on-surface-variant mb-1">
                  ID Type
                </label>
                <select
                  value={idType}
                  onChange={(e) => setIdType(e.target.value)}
                  className="w-full px-3 py-2 bg-surface-container-lowest rounded-lg border border-surface-container-high text-[13px] text-on-surface focus:border-primary outline-none"
                >
                  <option value="Aadhaar Card">Aadhaar Card</option>
                  <option value="PAN Card">PAN Card</option>
                  <option value="Driving License">Driving License</option>
                  <option value="Passport">Passport</option>
                  <option value="Voter ID">Voter ID</option>
                </select>
              </div>
              <div>
                <label className="block font-mono-label text-[11px] text-on-surface-variant mb-1">
                  ID Number
                </label>
                <input
                  type="text"
                  value={idNumber}
                  onChange={(e) => setIdNumber(e.target.value)}
                  placeholder="XXXX-XXXX-1234"
                  className="w-full px-3 py-2 bg-surface-container-lowest rounded-lg border border-surface-container-high text-[13px] font-mono-label text-on-surface focus:border-primary outline-none"
                />
              </div>
            </div>

            <label className="flex items-center gap-2 mt-3 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={idVerified}
                onChange={(e) => setIdVerified(e.target.checked)}
                className="w-4 h-4 rounded accent-primary"
              />
              <span className="text-[12px] text-on-surface">
                Original ID physically verified at check-in
              </span>
            </label>
          </div>

          {/* 4. Payment & Status */}
          <div className="pt-4 border-t border-surface-container-high bg-surface-container-low -mx-4 sm:-mx-5 p-4 sm:p-5">
            <div className="flex items-center justify-between mb-2">
              <span className="font-mono-label text-[11px] uppercase tracking-wider text-secondary font-semibold">
                4. Payment &amp; Status
              </span>
              <span className="font-mono-label text-[13px] font-bold text-on-surface">
                Total: ₹{totalAmount.toLocaleString("en-IN")}
              </span>
            </div>

            <div className="mt-2 grid grid-cols-12 gap-2 bg-surface-container-lowest p-2.5 rounded-lg">
              <div className="col-span-4">
                <label className="block font-mono-label text-[10px] text-secondary uppercase mb-0.5">
                  Paid (₹)
                </label>
                <input
                  type="number"
                  min={0}
                  max={totalAmount}
                  value={paidAmount}
                  onChange={(e) => setPaidAmount(Number(e.target.value) || 0)}
                  className="w-full font-mono-label text-[12px] font-semibold text-on-surface bg-transparent outline-none"
                />
              </div>
              <div className="col-span-4">
                <label className="block font-mono-label text-[10px] text-secondary uppercase mb-0.5">
                  Status
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as BookingStatus)}
                  className="w-full text-[11px] font-mono-label bg-surface-container-high px-1.5 py-1 rounded outline-none"
                >
                  <option value="Confirmed">Confirmed</option>
                  <option value="Checked-In">Checked-In</option>
                  <option value="Due Today">Due Today</option>
                  <option value="Pending">Pending</option>
                  <option value="Checked-Out">Checked-Out</option>
                  <option value="Void">Void</option>
                </select>
              </div>
              <div className="col-span-4">
                <label className="block font-mono-label text-[10px] text-secondary uppercase mb-0.5">
                  Method
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="w-full text-[11px] font-mono-label bg-surface-container-high px-1.5 py-1 rounded outline-none"
                >
                  <option value="UPI / GPay">UPI</option>
                  <option value="Cash">Cash</option>
                  <option value="Prepaid Card">Card</option>
                  <option value="Bank Transfer">NEFT</option>
                </select>
              </div>
            </div>

            <div className="mt-2.5 flex items-center justify-between p-2.5 rounded-lg bg-tertiary-fixed text-on-tertiary-fixed-variant">
              <span className="font-mono-label text-[11px] font-semibold">
                Balance Due
              </span>
              <span className="font-mono-label text-[14px] font-bold">
                ₹{balanceAmount.toLocaleString("en-IN")}
              </span>
            </div>
          </div>
        </div>

        {/* Sticky Footer */}
        <div className="p-3.5 sm:p-4 bg-surface-container-lowest border-t border-surface-container-high flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {booking && onDeleted ? (
              confirmDelete ? (
                <button
                  type="button"
                  onClick={() => {
                    if (deleteBooking(booking.id)) {
                      onDeleted(booking.id);
                      onClose();
                    }
                  }}
                  className="px-3 py-2 rounded-lg bg-error text-white text-[12px] font-semibold cursor-pointer"
                >
                  Confirm Delete
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="px-3 py-2 rounded-lg text-error hover:bg-error/10 text-[12px] font-medium cursor-pointer"
                >
                  Delete
                </button>
              )
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="px-3 py-2 text-on-surface-variant hover:text-on-surface text-[12px] rounded hover:bg-surface-container cursor-pointer"
              >
                Cancel
              </button>
            )}

            {booking && (
              <a
                href={buildBookingReminderUrl(booking)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-paddy-olive/15 text-paddy-olive hover:bg-paddy-olive/25 text-[12px] font-semibold transition-colors"
              >
                <span className="material-symbols-outlined text-[16px]">
                  chat
                </span>
                <span>WhatsApp</span>
              </a>
            )}
          </div>

          <button
            type="submit"
            disabled={saving || selectedCottageIds.length === 0}
            className="flex items-center gap-1.5 bg-primary text-on-primary hover:bg-primary-container px-4 sm:px-5 py-2.5 rounded-lg text-[12px] font-semibold transition-colors shadow-sm cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
          >
            <span className="material-symbols-outlined text-[16px]">save</span>
            <span>
              {saving
                ? "Saving..."
                : booking
                ? "Update Booking"
                : "Save Booking"}
            </span>
          </button>
        </div>
      </form>
    </>
  );
}
