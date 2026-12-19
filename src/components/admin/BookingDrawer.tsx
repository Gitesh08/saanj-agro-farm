"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { createBooking, currentBookings, removeBooking, saveBooking } from "@/lib/liveData";
import { buildBookingReminderUrl } from "@/lib/whatsapp";
import SafariBarTint from "./SafariBarTint";
import type {
  Booking,
  BookingStatus,
  Cottage,
  PackageId,
  PackageRate,
} from "@/lib/types";

function todayLocal(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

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
  const effectiveOut =
    isDayVisit || checkOut <= checkIn ? addDaysLocal(checkIn, 1) : checkOut;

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
        b.cottageIds && b.cottageIds.length > 0
          ? b.cottageIds
          : b.cottageId && b.cottageId !== "no-room"
          ? [b.cottageId]
          : [];
      ids.forEach((id) => occ.add(id));
    }
  }
  return occ;
}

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

const STATUS_OPTIONS: BookingStatus[] = [
  "Confirmed",
  "Checked-In",
  "Due Today",
  "Pending",
  "Checked-Out",
  "Void",
];

const PAYMENT_METHODS = ["UPI / GPay", "Cash", "Prepaid Card", "Bank Transfer"];

const ID_TYPES = [
  "Aadhaar Card",
  "PAN Card",
  "Driving License",
  "Passport",
  "Voter ID",
];

export default function BookingDrawer(props: BookingDrawerProps) {
  if (!props.open) return null;
  const instanceKey = `${props.booking?.id ?? "new"}-${
    props.defaultCottageId ?? ""
  }-${props.defaultCheckIn ?? ""}`;
  return <BookingDrawerContent key={instanceKey} {...props} />;
}

function BookingDrawerContent({
  open,
  onClose,
  booking,
  cottages,
  packages,
  defaultCottageId,
  defaultCheckIn,
  onSaved,
  onDeleted,
}: BookingDrawerProps) {
  const sheetRef = useRef<HTMLFormElement>(null);

  const initialPkgId: PackageId = booking?.packageId ?? "overnight";
  const initialCi = booking ? booking.checkIn : defaultCheckIn || todayLocal();
  const initialCo = booking
    ? booking.checkOut
    : addDaysLocal(initialCi, 1);

  const initialRooms = (() => {
    if (booking) {
      if (booking.cottageIds) return booking.cottageIds;
      return booking.cottageId && booking.cottageId !== "no-room"
        ? [booking.cottageId]
        : [];
    }
    const occ = getOccupiedCottageIdsForRange(
      currentBookings(),
      cottages,
      initialCi,
      initialCo,
      initialPkgId === "day"
    );
    const preferred =
      defaultCottageId && !occ.has(defaultCottageId)
        ? defaultCottageId
        : cottages.find((c) => !occ.has(c.id))?.id;
    return preferred ? [preferred] : [];
  })();

  const initialMeals = (() => {
    if (!booking) return { veg: 2, nonVeg: 0 };
    const totalPax = booking.adults + booking.children;
    if (
      typeof booking.vegCount === "number" &&
      typeof booking.nonVegCount === "number"
    ) {
      return { veg: booking.vegCount, nonVeg: booking.nonVegCount };
    }
    return booking.mealPlan === "veg"
      ? { veg: totalPax, nonVeg: 0 }
      : { veg: 0, nonVeg: totalPax };
  })();

  const initialPackageRate =
    packages.find((p) => p.id === initialPkgId) || packages[0];
  const initialNights =
    initialPkgId === "day"
      ? 0
      : Math.max(
          1,
          Math.round(
            (new Date(initialCo + "T00:00:00").getTime() -
              new Date(initialCi + "T00:00:00").getTime()) /
              86400000
          )
        );
  const initialCalcTotal =
    initialPkgId === "buyout"
      ? initialPackageRate.weekdayTariff
      : ((booking?.adults ?? 2) *
          (initialPackageRate.adultBase + initialPackageRate.acAddon) +
          (booking?.children ?? 0) * initialPackageRate.childBase +
          initialMeals.nonVeg * initialPackageRate.mealAddon) *
        (initialPkgId === "day" ? 1 : Math.max(1, initialNights));

  const [guestName, setGuestName] = useState(booking?.guestName ?? "");
  const [phone, setPhone] = useState(booking?.phone ?? "+91 ");
  const [email] = useState(booking?.email ?? "");
  const [city, setCity] = useState(booking?.city ?? "Mumbai");
  const [packageId, setPackageId] = useState<PackageId>(initialPkgId);
  const [selectedCottageIds, setSelectedCottageIds] =
    useState<string[]>(initialRooms);
  const [checkIn, setCheckIn] = useState(initialCi);
  const [checkOut, setCheckOut] = useState(initialCo);
  const [checkInTime, setCheckInTime] = useState(
    booking?.checkInTime ?? (initialPkgId === "day" ? "09:00" : "13:00")
  );
  const [checkOutTime, setCheckOutTime] = useState(
    booking?.checkOutTime ?? (initialPkgId === "day" ? "18:00" : "11:00")
  );
  const [adults, setAdults] = useState(booking?.adults ?? 2);
  const [children, setChildren] = useState(booking?.children ?? 0);
  const [vegCount, setVegCount] = useState(initialMeals.veg);
  const [nonVegCount, setNonVegCount] = useState(initialMeals.nonVeg);
  const [dietaryNotes, setDietaryNotes] = useState(
    booking?.dietaryNotes ?? ""
  );
  const [showNoteInput, setShowNoteInput] = useState(
    Boolean(booking?.dietaryNotes?.trim())
  );

  const [showIdSection, setShowIdSection] = useState(
    Boolean(booking?.idNumber?.trim() || booking?.idVerified)
  );
  const [idVerified, setIdVerified] = useState(booking?.idVerified ?? false);
  const [idType, setIdType] = useState(booking?.idType || "Aadhaar Card");
  const [idNumber, setIdNumber] = useState(booking?.idNumber ?? "");

  const [customTotalAmount, setCustomTotalAmount] = useState<number | null>(
    booking && booking.totalAmount !== initialCalcTotal
      ? booking.totalAmount
      : null
  );
  const [paidAmount, setPaidAmount] = useState(booking?.paidAmount ?? 0);
  const [paymentMethod, setPaymentMethod] = useState(
    booking?.paymentMethod ?? "UPI / GPay"
  );
  const [status, setStatus] = useState<BookingStatus>(
    booking?.status ?? "Confirmed"
  );
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [saveError, setSaveError] = useState("");

  const syncRoomsForRange = (
    nextCi: string,
    nextCo: string,
    nextPkgId: PackageId
  ) => {
    if (booking) return;
    const occ = getOccupiedCottageIdsForRange(
      currentBookings(),
      cottages,
      nextCi,
      nextCo,
      nextPkgId === "day"
    );
    setSelectedCottageIds((prev) => {
      if (nextPkgId === "day") {
        // Rooms are optional for day picnics; drop any occupied ones cleanly
        return prev.filter((id) => !occ.has(id));
      }
      const stillFree = prev.filter((id) => !occ.has(id));
      if (stillFree.length === prev.length && stillFree.length > 0) return prev;
      if (stillFree.length > 0) return stillFree;
      const fallback = cottages.find((c) => !occ.has(c.id))?.id;
      return fallback ? [fallback] : [];
    });
  };

  // Smooth GSAP drawer/sheet entrance + Escape to close
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);

    if (
      sheetRef.current &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      const isDesktop = window.matchMedia("(min-width: 640px)").matches;
      gsap.fromTo(
        sheetRef.current,
        isDesktop ? { x: 32, opacity: 0.9 } : { y: 36, opacity: 0.9 },
        {
          x: 0,
          y: 0,
          opacity: 1,
          duration: 0.28,
          ease: "power3.out",
          clearProps: "transform",
        }
      );
    }

    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const dateOccupiedIds = getOccupiedCottageIdsForRange(
    currentBookings(),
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
  const primaryCottage = selectedCottages[0];
  const combinedCottageName =
    selectedCottages.length > 0
      ? selectedCottages.map((c) => c.name.split(":")[0]).join(", ")
      : "No Room (Day Pass)";

  const toggleCottage = (id: string) => {
    if (dateOccupiedIds.has(id) && !selectedCottageIds.includes(id)) return;
    setSelectedCottageIds((prev) => {
      if (prev.includes(id)) {
        // Day picnic can unselect down to 0 rooms; overnight requires at least 1 room
        if (packageId === "day" || prev.length > 1) {
          return prev.filter((item) => item !== id);
        }
        return prev;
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

  const handleCheckInChange = (nextCi: string) => {
    const nextCo =
      packageId !== "day" && nextCi >= checkOut
        ? addDaysLocal(nextCi, Math.max(1, nights))
        : checkOut;
    setCheckIn(nextCi);
    if (nextCo !== checkOut) setCheckOut(nextCo);
    syncRoomsForRange(nextCi, nextCo, packageId);
  };

  const handleCheckOutChange = (nextCo: string) => {
    setCheckOut(nextCo);
    syncRoomsForRange(checkIn, nextCo, packageId);
  };

  const handlePackageChange = (nextPkgId: PackageId) => {
    setPackageId(nextPkgId);
    const nextCo =
      nextPkgId !== "day" && checkOut <= checkIn
        ? addDaysLocal(checkIn, 1)
        : checkOut;
    if (nextCo !== checkOut) setCheckOut(nextCo);

    if (!booking) {
      setCheckInTime(nextPkgId === "day" ? "09:00" : "13:00");
      setCheckOutTime(nextPkgId === "day" ? "18:00" : "11:00");
      if (nextPkgId === "day" && !defaultCottageId) {
        setSelectedCottageIds([]);
        return;
      }
    }
    syncRoomsForRange(checkIn, nextCo, nextPkgId);
  };

  const updateHeadcount = (nextAdults: number, nextChildren: number) => {
    const prevTotal = adults + children;
    const nextTotal = nextAdults + nextChildren;
    const delta = nextTotal - prevTotal;
    setAdults(nextAdults);
    setChildren(nextChildren);

    // Keep total plates aligned cleanly when meals match headcount
    if (vegCount + nonVegCount === prevTotal) {
      if (delta > 0) {
        setVegCount((v) => v + delta);
      } else if (delta < 0) {
        let rem = Math.abs(delta);
        const takeVeg = Math.min(vegCount, rem);
        const newVeg = vegCount - takeVeg;
        rem -= takeVeg;
        const newNonVeg = Math.max(0, nonVegCount - rem);
        setVegCount(newVeg);
        setNonVegCount(newNonVeg);
      }
    }
  };

  const totalGuests = adults + children;
  const recommendedRooms = Math.max(1, Math.ceil(totalGuests / 4));

  const perNightTotal =
    packageId === "buyout"
      ? selectedPkg.weekdayTariff
      : adults * (selectedPkg.adultBase + selectedPkg.acAddon) +
        children * selectedPkg.childBase +
        nonVegCount * selectedPkg.mealAddon;
  const calculatedTotal =
    packageId === "day" ? perNightTotal : perNightTotal * Math.max(1, nights);
  const totalAmount =
    customTotalAmount !== null ? Math.max(0, customTotalAmount) : calculatedTotal;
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
    setSaveError("");
    try {
      const payload: Omit<Booking, "id" | "ref" | "createdAt"> = {
        source: booking?.source || "Walk-in Direct",
        guestName: guestName.trim() || "Walk-in Guest",
        phone: phone.trim(),
        email: email.trim(),
        city: city.trim(),
        packageId,
        packageName: selectedPkg.name,
        cottageId: primaryCottage ? primaryCottage.id : "no-room",
        cottageIds: selectedCottageIds,
        cottageName: combinedCottageName,
        isAC: selectedCottages.some((c) => c.isAC),
        checkIn,
        checkOut: packageId === "day" ? checkIn : checkOut,
        checkInTime,
        checkOutTime,
        nights,
        adults,
        children,
        mealPlan: mealPlan as Booking["mealPlan"],
        vegCount,
        nonVegCount,
        mealLabel,
        dietaryNotes: dietaryNotes.trim() || undefined,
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
        ? await saveBooking(booking.id, payload)
        : await createBooking(payload);
      onSaved(saved);
      onClose();
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : "Couldn't save. Try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      {/* Quiet Backdrop */}
      <div
        className="fixed inset-0 bg-starlit-banyan-night/45 backdrop-blur-[2px] z-50"
        onClick={onClose}
      />

      {/* Mobile Bottom Sheet / Desktop Right Drawer */}
      <form
        ref={sheetRef}
        onSubmit={handleSave}
        className="fixed inset-x-0 bottom-0 max-h-[93dvh] rounded-t-2xl sm:rounded-none sm:top-0 sm:right-0 sm:left-auto sm:bottom-0 sm:max-h-none sm:w-[500px] bg-warm-khadi-ivory shadow-2xl z-50 flex flex-col justify-between overflow-hidden border-t sm:border-t-0 sm:border-l border-earthy-teak/15 font-admin text-roasted-tamarind"
      >
        {/* Top Sheet Header */}
        <div className="px-4 pt-2.5 pb-3.5 sm:px-6 sm:py-4 bg-white border-b border-earthy-teak/12 shrink-0">
          {/* Mobile Pull Bar */}
          <div className="w-10 h-1 rounded-full bg-earthy-teak/20 mx-auto mb-2.5 sm:hidden" />

          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-[17px] font-semibold text-roasted-tamarind truncate">
                  {booking ? `Edit ${booking.ref}` : "New Booking"}
                </h2>
                {booking && (
                  <span className="font-mono-label text-[10px] px-2 py-0.5 rounded-full bg-sandstone-courtyard text-earthy-teak">
                    {booking.status}
                  </span>
                )}
              </div>
              <p className="text-[12px] text-earthy-teak mt-0.5">
                Fill guest, room &amp; meal details in one pass
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close booking form"
              className="w-9 h-9 rounded-lg border border-earthy-teak/15 text-earthy-teak hover:text-roasted-tamarind hover:bg-sandstone-courtyard/50 flex items-center justify-center transition-colors cursor-pointer shrink-0"
            >
              <span className="material-symbols-outlined text-[20px]">close</span>
            </button>
          </div>
        </div>

        {/* Scrollable Form Body */}
        <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-6 sm:py-5 space-y-5">
          {/* Section 1: Stay Plan, Dates & Rooms */}
          <section className="bg-white rounded-xl border border-earthy-teak/15 p-3.5 sm:p-4 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-[12px] font-semibold uppercase tracking-[0.06em] text-earthy-teak">
                1. Package &amp; Dates
              </span>
              <span className="font-mono-label text-[11px] font-semibold text-sunset-terracotta tabular-nums">
                ₹{selectedPkg.weekdayTariff.toLocaleString("en-IN")}/person
              </span>
            </div>

            {/* Package Switcher Pills */}
            {packages.length <= 3 ? (
              <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-warm-khadi-ivory border border-earthy-teak/12">
                {packages.map((pkg) => {
                  const active = pkg.id === packageId;
                  return (
                    <button
                      key={pkg.id}
                      type="button"
                      onClick={() => handlePackageChange(pkg.id)}
                      className={`py-2.5 px-3 rounded-lg text-left transition-all cursor-pointer ${
                        active
                          ? "bg-starlit-banyan-night text-warm-khadi-ivory shadow-2xs"
                          : "text-earthy-teak hover:text-roasted-tamarind"
                      }`}
                    >
                      <div className="text-[13px] font-semibold leading-tight truncate">
                        {pkg.name}
                      </div>
                      <div
                        className={`font-mono-label text-[10px] mt-0.5 truncate ${
                          active ? "text-marigold-dusk" : "text-earthy-teak/75"
                        }`}
                      >
                        {pkg.subtitle}
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="relative">
                <select
                  value={packageId}
                  onChange={(e) => handlePackageChange(e.target.value as PackageId)}
                  className="w-full h-11 pl-3 pr-9 appearance-none bg-white rounded-lg border border-earthy-teak/20 text-[14px] font-medium text-roasted-tamarind focus:border-roasted-tamarind outline-none cursor-pointer"
                >
                  {packages.map((pkg) => (
                    <option key={pkg.id} value={pkg.id}>
                      {pkg.name}
                    </option>
                  ))}
                </select>
                <span className="material-symbols-outlined text-[18px] text-earthy-teak pointer-events-none absolute right-3 top-1/2 -translate-y-1/2">
                  expand_more
                </span>
              </div>
            )}

            {/* Check-in & Check-out Dates + Timings */}
            <div className="space-y-3">
              {/* Row 1: Check-in / Visit Date + Time */}
              <div>
                <label className="block text-[12px] font-medium text-earthy-teak mb-1.5">
                  {packageId === "day"
                    ? "Visit Date & Arrival Time"
                    : "Check-in Date & Time"}
                </label>
                <div className="grid grid-cols-12 gap-2">
                  <div className="relative col-span-7 min-w-0">
                    <input
                      type="date"
                      value={checkIn}
                      onChange={(e) => handleCheckInChange(e.target.value)}
                      className="date-input-clean w-full min-w-0 h-11 pl-3 pr-9 appearance-none bg-white rounded-lg border border-earthy-teak/20 font-mono-label text-[13px] text-roasted-tamarind focus:border-roasted-tamarind outline-none"
                    />
                    <button
                      type="button"
                      tabIndex={-1}
                      aria-label="Pick check-in date"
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
                  <div className="col-span-5 min-w-0">
                    <input
                      type="time"
                      aria-label={
                        packageId === "day" ? "Arrival time" : "Check-in time"
                      }
                      value={checkInTime}
                      onChange={(e) => setCheckInTime(e.target.value)}
                      className="w-full min-w-0 h-11 px-2.5 bg-white rounded-lg border border-earthy-teak/20 font-mono-label text-[13px] text-roasted-tamarind focus:border-roasted-tamarind outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Row 2: Check-out Date + Time (or Departure Time for Day Picnic) */}
              {packageId === "day" ? (
                <div>
                  <label className="block text-[12px] font-medium text-earthy-teak mb-1.5">
                    Day Picnic Exit Time
                  </label>
                  <div className="grid grid-cols-12 gap-2">
                    <div className="col-span-7 min-w-0 h-11 px-3 rounded-lg border border-earthy-teak/12 bg-warm-khadi-ivory/70 flex items-center text-[12.5px] text-earthy-teak">
                      Same-Day Return
                    </div>
                    <div className="col-span-5 min-w-0">
                      <input
                        type="time"
                        aria-label="Day picnic exit time"
                        value={checkOutTime}
                        onChange={(e) => setCheckOutTime(e.target.value)}
                        className="w-full min-w-0 h-11 px-2.5 bg-white rounded-lg border border-earthy-teak/20 font-mono-label text-[13px] text-roasted-tamarind focus:border-roasted-tamarind outline-none"
                      />
                    </div>
                  </div>
                </div>
              ) : (
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-[12px] font-medium text-earthy-teak">
                      Check-out Date &amp; Time
                    </label>
                    <span className="font-mono-label text-[11px] font-semibold text-paddy-olive">
                      {nights} {nights === 1 ? "Night" : "Nights"}
                    </span>
                  </div>
                  <div className="grid grid-cols-12 gap-2">
                    <div className="relative col-span-7 min-w-0">
                      <input
                        type="date"
                        value={checkOut}
                        min={addDaysLocal(checkIn, 1)}
                        onChange={(e) => handleCheckOutChange(e.target.value)}
                        className="date-input-clean w-full min-w-0 h-11 pl-3 pr-9 appearance-none bg-white rounded-lg border border-earthy-teak/20 font-mono-label text-[13px] text-roasted-tamarind focus:border-roasted-tamarind outline-none"
                      />
                      <button
                        type="button"
                        tabIndex={-1}
                        aria-label="Pick check-out date"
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
                    <div className="col-span-5 min-w-0">
                      <input
                        type="time"
                        aria-label="Check-out time"
                        value={checkOutTime}
                        onChange={(e) => setCheckOutTime(e.target.value)}
                        className="w-full min-w-0 h-11 px-2.5 bg-white rounded-lg border border-earthy-teak/20 font-mono-label text-[13px] text-roasted-tamarind focus:border-roasted-tamarind outline-none"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Room Allotment Grid (Optional for Day Picnic) */}
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <label className="text-[12px] font-medium text-earthy-teak">
                  {packageId === "day"
                    ? `Rooms (Optional · ${
                        selectedCottageIds.length === 0
                          ? "No Room"
                          : `${selectedCottageIds.length} selected`
                      })`
                    : `Assign Rooms (${selectedCottageIds.length} selected)`}
                </label>

                {packageId === "day" ? (
                  <button
                    type="button"
                    onClick={() => setSelectedCottageIds([])}
                    className={`px-2.5 py-1 rounded-md font-mono-label text-[10.5px] font-semibold border transition-colors cursor-pointer ${
                      selectedCottageIds.length === 0
                        ? "bg-starlit-banyan-night text-warm-khadi-ivory border-starlit-banyan-night"
                        : "bg-warm-khadi-ivory text-earthy-teak border-earthy-teak/20 hover:text-roasted-tamarind"
                    }`}
                  >
                    No Room (Day Pass)
                  </button>
                ) : (
                  totalGuests > selectedCottages.length * 4 && (
                    <span className="font-mono-label text-[10px] text-sunset-terracotta font-medium">
                      Suggest {recommendedRooms} rooms ({totalGuests} guests)
                    </span>
                  )
                )}
              </div>

              <div className="grid grid-cols-2 gap-2">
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
                      className={`min-h-[48px] px-3 py-2 rounded-xl border text-left transition-colors flex items-center justify-between gap-2 ${
                        selected
                          ? "bg-starlit-banyan-night text-warm-khadi-ivory border-starlit-banyan-night cursor-pointer"
                          : blocked
                          ? "bg-stone-100 border-stone-200 text-stone-400 cursor-not-allowed opacity-70"
                          : "bg-warm-khadi-ivory/50 border-earthy-teak/18 text-roasted-tamarind hover:border-earthy-teak/45 cursor-pointer"
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-[13px] font-semibold leading-tight truncate">
                          {c.name.split(":")[0]}
                        </div>
                        <div
                          className={`font-mono-label text-[10px] mt-0.5 flex items-center gap-1 ${
                            selected
                              ? "text-marigold-dusk"
                              : isOcc
                              ? "text-stone-400"
                              : "text-paddy-olive"
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              selected
                                ? "bg-marigold-dusk"
                                : isOcc
                                ? "bg-stone-400"
                                : "bg-paddy-olive"
                            }`}
                          />
                          <span>
                            {c.isAC ? "AC" : "Non-AC"} ·{" "}
                            {isOcc ? "Occupied" : "Vacant"}
                          </span>
                        </div>
                      </div>
                      <span className="material-symbols-outlined text-[18px] shrink-0">
                        {selected
                          ? "check_circle"
                          : blocked
                          ? "block"
                          : "radio_button_unchecked"}
                      </span>
                    </button>
                  );
                })}
              </div>

              {packageId !== "day" && selectedCottageIds.length === 0 && (
                <p className="text-[12px] text-error font-medium mt-2">
                  All {cottages.length} rooms are occupied on these dates. Choose another date.
                </p>
              )}
            </div>
          </section>

          {/* Section 2: Guest Contact */}
          <section className="bg-white rounded-xl border border-earthy-teak/15 p-3.5 sm:p-4 space-y-3">
            <span className="block text-[12px] font-semibold uppercase tracking-[0.06em] text-earthy-teak">
              2. Guest Contact
            </span>

            <div>
              <label className="block text-[12px] font-medium text-earthy-teak mb-1">
                Guest Full Name *
              </label>
              <input
                required
                type="text"
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                placeholder="e.g. Ananya Deshmukh"
                className="w-full h-11 px-3 bg-white text-roasted-tamarind text-[14px] rounded-lg border border-earthy-teak/20 focus:border-roasted-tamarind outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[12px] font-medium text-earthy-teak mb-1">
                  WhatsApp Mobile *
                </label>
                <input
                  required
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98201 44512"
                  className="w-full h-11 px-3 bg-white text-roasted-tamarind text-[14px] font-mono-label rounded-lg border border-earthy-teak/20 focus:border-roasted-tamarind outline-none"
                />
              </div>
              <div>
                <label className="block text-[12px] font-medium text-earthy-teak mb-1">
                  City / Origin
                </label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Mumbai"
                  className="w-full h-11 px-3 bg-white text-roasted-tamarind text-[14px] rounded-lg border border-earthy-teak/20 focus:border-roasted-tamarind outline-none"
                />
              </div>
            </div>
          </section>

          {/* Section 3: Guests & Meal Split (Grouped Card, Tactile 40px Steppers) */}
          <section className="bg-white rounded-xl border border-earthy-teak/15 overflow-hidden">
            <div className="px-3.5 py-3 sm:px-4 bg-warm-khadi-ivory/50 border-b border-earthy-teak/12 flex items-center justify-between gap-2">
              <span className="text-[12px] font-semibold uppercase tracking-[0.06em] text-earthy-teak">
                3. Guests &amp; Chulha Meals
              </span>
              <span className="font-mono-label text-[11px] font-semibold text-paddy-olive">
                {totalGuests} {totalGuests === 1 ? "Guest" : "Guests"} ·{" "}
                {mealLabel}
              </span>
            </div>

            <div className="divide-y divide-earthy-teak/10">
              {/* Adults Row */}
              <div className="px-3.5 py-3 sm:px-4 flex items-center justify-between gap-3">
                <div>
                  <div className="text-[14px] font-medium text-roasted-tamarind">
                    Adults
                  </div>
                  <div className="text-[11.5px] text-earthy-teak">
                    12+ years
                  </div>
                </div>
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    aria-label="Decrease adults"
                    onClick={() =>
                      updateHeadcount(Math.max(1, adults - 1), children)
                    }
                    className="w-10 h-10 rounded-lg border border-earthy-teak/20 bg-warm-khadi-ivory/60 hover:bg-sandstone-courtyard flex items-center justify-center text-[17px] font-semibold cursor-pointer"
                  >
                    -
                  </button>
                  <span className="font-mono-label text-[15px] font-semibold w-7 text-center tabular-nums">
                    {adults}
                  </span>
                  <button
                    type="button"
                    aria-label="Increase adults"
                    onClick={() =>
                      updateHeadcount(Math.min(50, adults + 1), children)
                    }
                    className="w-10 h-10 rounded-lg border border-earthy-teak/20 bg-warm-khadi-ivory/60 hover:bg-sandstone-courtyard flex items-center justify-center text-[17px] font-semibold cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>

              {/* Children Row */}
              <div className="px-3.5 py-3 sm:px-4 flex items-center justify-between gap-3">
                <div>
                  <div className="text-[14px] font-medium text-roasted-tamarind">
                    Children
                  </div>
                  <div className="text-[11.5px] text-earthy-teak">
                    5 to 11 years
                  </div>
                </div>
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    aria-label="Decrease children"
                    onClick={() =>
                      updateHeadcount(adults, Math.max(0, children - 1))
                    }
                    className="w-10 h-10 rounded-lg border border-earthy-teak/20 bg-warm-khadi-ivory/60 hover:bg-sandstone-courtyard flex items-center justify-center text-[17px] font-semibold cursor-pointer"
                  >
                    -
                  </button>
                  <span className="font-mono-label text-[15px] font-semibold w-7 text-center tabular-nums">
                    {children}
                  </span>
                  <button
                    type="button"
                    aria-label="Increase children"
                    onClick={() =>
                      updateHeadcount(adults, Math.min(30, children + 1))
                    }
                    className="w-10 h-10 rounded-lg border border-earthy-teak/20 bg-warm-khadi-ivory/60 hover:bg-sandstone-courtyard flex items-center justify-center text-[17px] font-semibold cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>

              {/* Meal Split Row with 1-Tap Presets */}
              <div className="px-3.5 py-3.5 sm:px-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[13px] font-medium text-roasted-tamarind">
                    Meal Plates Split
                  </span>
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setVegCount(totalGuests);
                        setNonVegCount(0);
                      }}
                      className={`px-2.5 py-1 rounded-md font-mono-label text-[10.5px] font-semibold border transition-colors cursor-pointer ${
                        vegCount === totalGuests && nonVegCount === 0
                          ? "bg-paddy-olive text-white border-paddy-olive"
                          : "bg-warm-khadi-ivory text-earthy-teak border-earthy-teak/20 hover:text-roasted-tamarind"
                      }`}
                    >
                      All Veg
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setVegCount(0);
                        setNonVegCount(totalGuests);
                      }}
                      className={`px-2.5 py-1 rounded-md font-mono-label text-[10.5px] font-semibold border transition-colors cursor-pointer ${
                        nonVegCount === totalGuests && vegCount === 0
                          ? "bg-sunset-terracotta text-white border-sunset-terracotta"
                          : "bg-warm-khadi-ivory text-earthy-teak border-earthy-teak/20 hover:text-roasted-tamarind"
                      }`}
                    >
                      All Non-Veg
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="rounded-xl border border-earthy-teak/15 bg-warm-khadi-ivory/45 px-3 py-2 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-paddy-olive" />
                      <span className="text-[13px] font-medium text-roasted-tamarind">
                        Veg
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        aria-label="Decrease veg count"
                        onClick={() => setVegCount((v) => Math.max(0, v - 1))}
                        className="w-9 h-9 rounded-lg border border-earthy-teak/20 bg-white flex items-center justify-center font-semibold cursor-pointer"
                      >
                        -
                      </button>
                      <span className="font-mono-label text-[14px] font-semibold w-6 text-center tabular-nums">
                        {vegCount}
                      </span>
                      <button
                        type="button"
                        aria-label="Increase veg count"
                        onClick={() => setVegCount((v) => Math.min(60, v + 1))}
                        className="w-9 h-9 rounded-lg border border-earthy-teak/20 bg-white flex items-center justify-center font-semibold cursor-pointer"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  <div className="rounded-xl border border-earthy-teak/15 bg-warm-khadi-ivory/45 px-3 py-2 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-sunset-terracotta" />
                      <span className="text-[13px] font-medium text-roasted-tamarind">
                        Non-Veg
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        aria-label="Decrease non-veg count"
                        onClick={() =>
                          setNonVegCount((n) => Math.max(0, n - 1))
                        }
                        className="w-9 h-9 rounded-lg border border-earthy-teak/20 bg-white flex items-center justify-center font-semibold cursor-pointer"
                      >
                        -
                      </button>
                      <span className="font-mono-label text-[14px] font-semibold w-6 text-center tabular-nums">
                        {nonVegCount}
                      </span>
                      <button
                        type="button"
                        aria-label="Increase non-veg count"
                        onClick={() =>
                          setNonVegCount((n) => Math.min(60, n + 1))
                        }
                        className="w-9 h-9 rounded-lg border border-earthy-teak/20 bg-white flex items-center justify-center font-semibold cursor-pointer"
                      >
                        +
                      </button>
                    </div>
                  </div>
                </div>

                {/* Optional Dietary / Special Request Note */}
                {!showNoteInput ? (
                  <button
                    type="button"
                    onClick={() => setShowNoteInput(true)}
                    className="inline-flex items-center gap-1 text-[12px] font-medium text-sunset-terracotta hover:underline cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[15px]">
                      add
                    </span>
                    <span>Add kitchen / special request note</span>
                  </button>
                ) : (
                  <div>
                    <label className="block text-[11.5px] font-medium text-earthy-teak mb-1">
                      Kitchen / Guest Note
                    </label>
                    <input
                      type="text"
                      value={dietaryNotes}
                      onChange={(e) => setDietaryNotes(e.target.value)}
                      placeholder="e.g. Jain food for 1 guest, Boisar 12:30 PM pickup"
                      className="w-full h-10 px-3 bg-white text-roasted-tamarind text-[13px] rounded-lg border border-earthy-teak/20 focus:border-roasted-tamarind outline-none"
                    />
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* Section 4: Payment & Booking Status */}
          <section className="bg-white rounded-xl border border-earthy-teak/15 p-3.5 sm:p-4 space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12px] font-semibold uppercase tracking-[0.06em] text-earthy-teak">
                4. Payment &amp; Status
              </span>
              {customTotalAmount !== null ? (
                <button
                  type="button"
                  onClick={() => setCustomTotalAmount(null)}
                  className="font-mono-label text-[11px] font-semibold text-sunset-terracotta hover:underline cursor-pointer"
                >
                  Rate ₹{calculatedTotal.toLocaleString("en-IN")} · Reset
                </button>
              ) : (
                <span className="font-mono-label text-[11px] text-earthy-teak tabular-nums">
                  Auto Rate: ₹{calculatedTotal.toLocaleString("en-IN")}
                </span>
              )}
            </div>

            {/* Editable Final Amount & Advance Paid */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[12px] font-medium text-earthy-teak mb-1">
                  Final Amount (₹)
                </label>
                <input
                  type="number"
                  min={0}
                  value={totalAmount}
                  onChange={(e) => {
                    const nextVal = Math.max(0, Number(e.target.value) || 0);
                    setCustomTotalAmount(
                      nextVal === calculatedTotal ? null : nextVal
                    );
                  }}
                  className="w-full h-11 px-3 bg-white rounded-lg border border-earthy-teak/25 font-mono-label text-[14px] font-bold text-roasted-tamarind focus:border-sunset-terracotta outline-none tabular-nums"
                />
              </div>

              <div>
                <label className="block text-[12px] font-medium text-earthy-teak mb-1">
                  Advance Paid (₹)
                </label>
                <input
                  type="number"
                  min={0}
                  max={totalAmount}
                  value={paidAmount}
                  onChange={(e) => setPaidAmount(Number(e.target.value) || 0)}
                  className="w-full h-11 px-3 bg-white rounded-lg border border-earthy-teak/20 font-mono-label text-[14px] font-semibold text-roasted-tamarind focus:border-roasted-tamarind outline-none tabular-nums"
                />
              </div>
            </div>

            {/* 1-Tap Payment Presets */}
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setPaidAmount(0)}
                className={`px-3 py-1.5 rounded-lg font-mono-label text-[11px] font-semibold border transition-colors cursor-pointer ${
                  paidAmount === 0
                    ? "bg-starlit-banyan-night text-warm-khadi-ivory border-starlit-banyan-night"
                    : "bg-warm-khadi-ivory/60 text-earthy-teak border-earthy-teak/20 hover:text-roasted-tamarind"
                }`}
              >
                Unpaid (₹0)
              </button>
              <button
                type="button"
                onClick={() => setPaidAmount(Math.round(totalAmount / 2))}
                className={`px-3 py-1.5 rounded-lg font-mono-label text-[11px] font-semibold border transition-colors cursor-pointer ${
                  paidAmount > 0 && paidAmount < totalAmount
                    ? "bg-starlit-banyan-night text-warm-khadi-ivory border-starlit-banyan-night"
                    : "bg-warm-khadi-ivory/60 text-earthy-teak border-earthy-teak/20 hover:text-roasted-tamarind"
                }`}
              >
                50% Advance (₹
                {Math.round(totalAmount / 2).toLocaleString("en-IN")})
              </button>
              <button
                type="button"
                onClick={() => setPaidAmount(totalAmount)}
                className={`px-3 py-1.5 rounded-lg font-mono-label text-[11px] font-semibold border transition-colors cursor-pointer ${
                  paidAmount >= totalAmount && totalAmount > 0
                    ? "bg-paddy-olive text-white border-paddy-olive"
                    : "bg-warm-khadi-ivory/60 text-earthy-teak border-earthy-teak/20 hover:text-roasted-tamarind"
                }`}
              >
                Full Paid (₹{totalAmount.toLocaleString("en-IN")})
              </button>
            </div>

            {/* Method & Status */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[12px] font-medium text-earthy-teak mb-1">
                  Method
                </label>
                <div className="relative">
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="w-full h-11 pl-3 pr-9 appearance-none bg-white rounded-lg border border-earthy-teak/20 text-[13px] font-medium text-roasted-tamarind focus:border-roasted-tamarind outline-none cursor-pointer"
                  >
                    {PAYMENT_METHODS.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                  <span className="material-symbols-outlined text-[18px] text-earthy-teak pointer-events-none absolute right-3 top-1/2 -translate-y-1/2">
                    expand_more
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-[12px] font-medium text-earthy-teak mb-1">
                  Booking Status
                </label>
                <div className="relative">
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as BookingStatus)}
                    className="w-full h-11 pl-3 pr-9 appearance-none bg-white rounded-lg border border-earthy-teak/20 text-[13px] font-medium text-roasted-tamarind focus:border-roasted-tamarind outline-none cursor-pointer"
                  >
                    {STATUS_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                  <span className="material-symbols-outlined text-[18px] text-earthy-teak pointer-events-none absolute right-3 top-1/2 -translate-y-1/2">
                    expand_more
                  </span>
                </div>
              </div>
            </div>

            {/* Balance Summary Bar */}
            <div className="pt-2.5 border-t border-earthy-teak/12 flex items-center justify-between">
              <span className="text-[12.5px] font-medium text-earthy-teak">
                {balanceAmount === 0 ? "Payment Status" : "Balance Due at Desk"}
              </span>
              <span
                className={`font-mono-label text-[15px] font-bold tabular-nums ${
                  balanceAmount === 0
                    ? "text-paddy-olive"
                    : "text-sunset-terracotta"
                }`}
              >
                {balanceAmount === 0
                  ? "Settled (₹0)"
                  : `₹${balanceAmount.toLocaleString("en-IN")}`}
              </span>
            </div>
          </section>

          {/* Section 5: Optional ID Verification (Collapsible on New Booking) */}
          <section className="bg-white rounded-xl border border-earthy-teak/15 overflow-hidden">
            <button
              type="button"
              onClick={() => setShowIdSection((prev) => !prev)}
              aria-expanded={showIdSection}
              className="w-full px-3.5 py-3 sm:px-4 flex items-center justify-between gap-2 text-left hover:bg-warm-khadi-ivory/40 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2 min-w-0">
                <span className="material-symbols-outlined text-[18px] text-earthy-teak">
                  badge
                </span>
                <span className="text-[13px] font-medium text-roasted-tamarind truncate">
                  ID Verification
                </span>
                <span className="font-mono-label text-[10.5px] text-earthy-teak">
                  {idVerified ? "· Verified" : idNumber ? "· Added" : "· Optional"}
                </span>
              </div>
              <span
                className={`material-symbols-outlined text-[19px] text-earthy-teak transition-transform duration-200 ${
                  showIdSection ? "rotate-180" : ""
                }`}
              >
                expand_more
              </span>
            </button>

            {showIdSection && (
              <div className="px-3.5 pb-4 pt-1 sm:px-4 space-y-3 border-t border-earthy-teak/10">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  <div>
                    <label className="block text-[12px] font-medium text-earthy-teak mb-1">
                      ID Type
                    </label>
                    <div className="relative">
                      <select
                        value={idType}
                        onChange={(e) => setIdType(e.target.value)}
                        className="w-full h-11 pl-3 pr-9 appearance-none bg-white rounded-lg border border-earthy-teak/20 text-[13px] text-roasted-tamarind focus:border-roasted-tamarind outline-none cursor-pointer"
                      >
                        {ID_TYPES.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                      <span className="material-symbols-outlined text-[18px] text-earthy-teak pointer-events-none absolute right-3 top-1/2 -translate-y-1/2">
                        expand_more
                      </span>
                    </div>
                  </div>
                  <div>
                    <label className="block text-[12px] font-medium text-earthy-teak mb-1">
                      ID Number
                    </label>
                    <input
                      type="text"
                      value={idNumber}
                      onChange={(e) => setIdNumber(e.target.value)}
                      placeholder="XXXX-XXXX-1234"
                      className="w-full h-11 px-3 bg-white rounded-lg border border-earthy-teak/20 text-[13px] font-mono-label text-roasted-tamarind focus:border-roasted-tamarind outline-none"
                    />
                  </div>
                </div>

                <label className="flex items-center gap-2.5 pt-1 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={idVerified}
                    onChange={(e) => setIdVerified(e.target.checked)}
                    className="w-4 h-4 rounded accent-sunset-terracotta"
                  />
                  <span className="text-[13px] text-roasted-tamarind">
                    Original ID physically verified at check-in
                  </span>
                </label>
              </div>
            )}
          </section>
        </div>

        {saveError && (
          <p role="alert" className="px-4 sm:px-6 py-2 bg-error/10 text-error text-[13px] font-medium shrink-0">
            {saveError}
          </p>
        )}

        {/* Sticky Thumb-Friendly Footer */}
        <div className="px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6 sm:py-4 bg-white border-t border-earthy-teak/15 flex items-center justify-between gap-2.5 shrink-0">
          <div className="flex items-center gap-2">
            {booking && onDeleted ? (
              confirmDelete ? (
                <button
                  type="button"
                  disabled={saving}
                  onClick={async () => {
                    setSaving(true);
                    setSaveError("");
                    try {
                      await removeBooking(booking.id);
                      onDeleted(booking.id);
                      onClose();
                    } catch (err) {
                      setSaveError(err instanceof Error ? err.message : "Couldn't delete. Try again.");
                      setSaving(false);
                    }
                  }}
                  className="inline-flex items-center gap-1.5 h-11 px-3.5 rounded-lg bg-error text-white text-[12.5px] font-semibold cursor-pointer disabled:opacity-60"
                >
                  {saving && (
                    <span className="material-symbols-outlined text-[16px] leading-none animate-spin">
                      progress_activity
                    </span>
                  )}
                  <span>{saving ? "Deleting..." : "Confirm Delete"}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="h-11 px-3 rounded-lg text-error hover:bg-error/10 text-[12.5px] font-medium cursor-pointer"
                >
                  Delete
                </button>
              )
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="h-11 px-3.5 text-earthy-teak hover:text-roasted-tamarind text-[13px] font-medium rounded-lg hover:bg-sandstone-courtyard/50 cursor-pointer"
              >
                Cancel
              </button>
            )}

            {booking && (
              <a
                href={buildBookingReminderUrl(booking)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 h-11 px-3 rounded-lg bg-paddy-olive/12 text-paddy-olive hover:bg-paddy-olive/20 text-[12.5px] font-semibold transition-colors"
              >
                <span className="material-symbols-outlined text-[17px]">
                  chat
                </span>
                <span className="hidden xs:inline sm:inline">WhatsApp</span>
              </a>
            )}
          </div>

          <button
            type="submit"
            disabled={
              saving || (packageId !== "day" && selectedCottageIds.length === 0)
            }
            className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 h-11 px-5 rounded-xl bg-sunset-terracotta hover:bg-primary text-white text-[13px] font-semibold transition-colors shadow-xs cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed"
          >
            <span
              className={`material-symbols-outlined text-[18px] leading-none ${
                saving ? "animate-spin" : ""
              }`}
            >
              {saving ? "progress_activity" : "check_circle"}
            </span>
            <span>
              {saving
                ? "Saving..."
                : booking
                ? "Update Booking"
                : `Save · ₹${totalAmount.toLocaleString("en-IN")}`}
            </span>
          </button>
        </div>
      </form>
      <SafariBarTint color="#ffffff" />
    </>
  );
}
