"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import type { MealPlan, PackageId, PackageRate } from "@/lib/types";

interface TariffCalculatorProps {
  packages: PackageRate[];
  initialCheckIn: string;
  initialAdults: number;
}

export default function TariffCalculator({
  packages,
  initialCheckIn,
  initialAdults,
}: TariffCalculatorProps) {
  const [selectedPkg, setSelectedPkg] = useState<PackageId>("overnight");
  const [isAC, setIsAC] = useState(true);
  const [adults, setAdults] = useState(initialAdults || 2);
  const [children, setChildren] = useState(0);
  const [meal, setMeal] = useState<MealPlan>("mixed");
  const [checkInDate, setCheckInDate] = useState(initialCheckIn);
  const totalRef = useRef<HTMLSpanElement>(null);

  // Booking modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [guestName, setGuestName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [city, setCity] = useState("Mumbai, Maharashtra");
  const [submitting, setSubmitting] = useState(false);
  const [bookingRef, setBookingRef] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const selectablePackages = packages.filter((p) => p.id !== "buyout");
  const currentPkg =
    selectablePackages.find((p) => p.id === selectedPkg) ||
    selectablePackages[0];

  const isWeekend = (() => {
    if (!checkInDate) return false;
    const day = new Date(checkInDate + "T00:00:00").getDay();
    return day === 0 || day === 6;
  })();

  const acAddon = selectedPkg !== "day" && isAC ? currentPkg.acAddon : 0;
  const mealAddon = meal === "mixed" ? currentPkg.mealAddon : 0;
  const surgeMultiplier =
    isWeekend && currentPkg.weekendSurgeEnabled
      ? 1 + currentPkg.weekendSurgePercent / 100
      : 1;

  const rawTotal =
    adults * (currentPkg.adultBase + acAddon + mealAddon) +
    children * currentPkg.childBase;
  const total = Math.round(rawTotal * surgeMultiplier);

  useEffect(() => {
    if (!totalRef.current) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.fromTo(
      totalRef.current,
      { opacity: 0.5, y: 4 },
      { opacity: 1, y: 0, duration: 0.25, ease: "power2.out" }
    );
  }, [total]);

  const childText =
    children > 0 ? ` + ${children} Child${children > 1 ? "ren" : ""}` : "";

  const whatsappMessage = `Hi Saanj Agro Tourism! I'd like to book: ${currentPkg.name} (${isAC ? "AC" : "Non-AC"}), Check-in: ${checkInDate}, ${adults} Adults${childText}, ${meal === "veg" ? "Pure Veg" : "Veg + Non-Veg"} meals. Estimated quote: Rs. ${total.toLocaleString("en-IN")}.`;
  const whatsappUrl = `https://wa.me/919800000000?text=${encodeURIComponent(whatsappMessage)}`;

  async function handleConfirmBooking(e: React.FormEvent) {
    e.preventDefault();
    if (!guestName.trim() || !phone.trim()) {
      setErrorMsg("Please enter your name and WhatsApp number.");
      return;
    }
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const checkOutDate =
        selectedPkg === "day"
          ? checkInDate
          : new Date(new Date(checkInDate + "T00:00:00").getTime() + 86400000)
              .toISOString()
              .slice(0, 10);

      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          source: "Website Direct",
          guestName: guestName.trim(),
          phone: phone.trim(),
          email: email.trim(),
          city: city.trim(),
          packageId: selectedPkg,
          packageName: currentPkg.name,
          cottageId: selectedPkg === "day" ? "cot-03" : "cot-04",
          cottageName:
            selectedPkg === "day"
              ? "Open Lawn & Pavilion"
              : "Cottage 04 (Mango Grove)",
          isAC,
          checkIn: checkInDate,
          checkOut: checkOutDate,
          nights: selectedPkg === "day" ? 0 : 1,
          adults,
          children,
          mealPlan: meal,
          mealLabel: meal === "veg" ? "Pure Veg Chulha" : "Veg + Chicken Chulha",
          totalAmount: total,
          paidAmount: 0,
          status: "Pending",
          idVerified: false,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Booking failed");
      setBookingRef(data.booking.ref);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to save booking");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section
      id="tariff-calculator"
      className="gsap-reveal w-full max-w-6xl mx-auto px-6 lg:px-12 py-16 lg:py-24"
    >
      <div className="bg-sandstone-courtyard/80 border border-earthy-teak/15 rounded-2xl p-6 sm:p-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-8 border-b border-earthy-teak/15">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-sunset-terracotta mb-2">
              Transparent Tariffs
            </p>
            <h2 className="font-editorial text-[32px] sm:text-[40px] leading-[1.12] tracking-[-0.015em] text-roasted-tamarind font-normal">
              Calculate Your Stay Quote
            </h2>
          </div>
          <div className="flex items-center gap-3 text-[12px] font-medium text-paddy-olive">
            <span>All chulha meals &amp; pool access included</span>
            {isWeekend && currentPkg.weekendSurgeEnabled && (
              <span className="px-2.5 py-1 rounded border border-marigold-dusk/50 bg-marigold-dusk/15 text-roasted-tamarind font-mono-label text-[11px]">
                Weekend +{currentPkg.weekendSurgePercent}%
              </span>
            )}
          </div>
        </div>

        {/* Architectural 2-Column Split: Controls Left, Live Summary Right */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-8">
          {/* Left: Configuration Controls */}
          <div className="lg:col-span-7 flex flex-col gap-6">
            {/* Package Selector */}
            <div>
              <span className="block text-[11px] font-semibold uppercase tracking-[0.1em] text-earthy-teak mb-2.5">
                1. Select Package
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {selectablePackages.map((pkg) => {
                  const active = pkg.id === selectedPkg;
                  return (
                    <button
                      key={pkg.id}
                      type="button"
                      onClick={() => setSelectedPkg(pkg.id)}
                      className={`p-3.5 rounded-xl text-left border transition-colors cursor-pointer ${
                        active
                          ? "bg-starlit-banyan-night text-warm-khadi-ivory border-starlit-banyan-night"
                          : "bg-warm-khadi-ivory text-roasted-tamarind border-earthy-teak/20 hover:border-earthy-teak/45"
                      }`}
                    >
                      <div className="text-[14px] font-medium">{pkg.name}</div>
                      <div
                        className={`font-mono-label text-[11px] mt-1 ${
                          active ? "text-marigold-dusk" : "text-earthy-teak"
                        }`}
                      >
                        ₹{pkg.adultBase.toLocaleString("en-IN")} / adult
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Date + Comfort + Meal */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="bg-warm-khadi-ivory border border-earthy-teak/15 rounded-xl p-4">
                <label
                  htmlFor="calc-date"
                  className="block text-[11px] font-semibold uppercase tracking-[0.1em] text-earthy-teak mb-2"
                >
                  2. Check-in Date
                </label>
                <input
                  id="calc-date"
                  type="date"
                  value={checkInDate}
                  onChange={(e) => setCheckInDate(e.target.value)}
                  className="w-full bg-transparent text-[15px] text-roasted-tamarind focus:outline-none cursor-pointer"
                />
              </div>

              <div className="bg-warm-khadi-ivory border border-earthy-teak/15 rounded-xl p-4">
                <span className="block text-[11px] font-semibold uppercase tracking-[0.1em] text-earthy-teak mb-2">
                  3. Cottage Comfort
                </span>
                <div className="flex items-center gap-1.5 bg-sandstone-courtyard p-1 rounded-lg">
                  <button
                    type="button"
                    onClick={() => setIsAC(true)}
                    className={`flex-1 py-1.5 rounded-md text-[12px] font-medium transition-colors cursor-pointer ${
                      isAC
                        ? "bg-sunset-terracotta text-white"
                        : "text-earthy-teak hover:text-roasted-tamarind"
                    }`}
                  >
                    AC Cottage
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsAC(false)}
                    className={`flex-1 py-1.5 rounded-md text-[12px] font-medium transition-colors cursor-pointer ${
                      !isAC
                        ? "bg-sunset-terracotta text-white"
                        : "text-earthy-teak hover:text-roasted-tamarind"
                    }`}
                  >
                    Non-AC
                  </button>
                </div>
              </div>
            </div>

            {/* Guests & Chulha Meal */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="bg-warm-khadi-ivory border border-earthy-teak/15 rounded-xl p-4 space-y-2.5">
                <span className="block text-[11px] font-semibold uppercase tracking-[0.1em] text-earthy-teak">
                  4. Guests
                </span>
                <div className="flex items-center justify-between">
                  <span className="text-[14px] text-roasted-tamarind">
                    Adults
                  </span>
                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => setAdults((a) => Math.max(1, a - 1))}
                      className="w-7 h-7 rounded-md border border-earthy-teak/25 text-roasted-tamarind flex items-center justify-center cursor-pointer hover:bg-sandstone-courtyard"
                    >
                      -
                    </button>
                    <span className="font-mono-label text-[14px] font-semibold w-5 text-center">
                      {adults}
                    </span>
                    <button
                      type="button"
                      onClick={() => setAdults((a) => Math.min(30, a + 1))}
                      className="w-7 h-7 rounded-md border border-earthy-teak/25 text-roasted-tamarind flex items-center justify-center cursor-pointer hover:bg-sandstone-courtyard"
                    >
                      +
                    </button>
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[14px] text-roasted-tamarind">
                    Children (5–10 yrs)
                  </span>
                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => setChildren((c) => Math.max(0, c - 1))}
                      className="w-7 h-7 rounded-md border border-earthy-teak/25 text-roasted-tamarind flex items-center justify-center cursor-pointer hover:bg-sandstone-courtyard"
                    >
                      -
                    </button>
                    <span className="font-mono-label text-[14px] font-semibold w-5 text-center">
                      {children}
                    </span>
                    <button
                      type="button"
                      onClick={() => setChildren((c) => Math.min(20, c + 1))}
                      className="w-7 h-7 rounded-md border border-earthy-teak/25 text-roasted-tamarind flex items-center justify-center cursor-pointer hover:bg-sandstone-courtyard"
                    >
                      +
                    </button>
                  </div>
                </div>
              </div>

              <div className="bg-warm-khadi-ivory border border-earthy-teak/15 rounded-xl p-4 flex flex-col justify-between">
                <span className="block text-[11px] font-semibold uppercase tracking-[0.1em] text-earthy-teak mb-2">
                  5. Chulha Meal Plan
                </span>
                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => setMeal("veg")}
                    className={`w-full py-2 px-3 rounded-lg text-[12px] font-medium text-left border transition-colors cursor-pointer ${
                      meal === "veg"
                        ? "bg-paddy-olive text-white border-paddy-olive"
                        : "bg-sandstone-courtyard/50 text-earthy-teak border-transparent hover:border-earthy-teak/25"
                    }`}
                  >
                    Pure Veg Chulha Thali
                  </button>
                  <button
                    type="button"
                    onClick={() => setMeal("mixed")}
                    className={`w-full py-2 px-3 rounded-lg text-[12px] font-medium text-left border transition-colors cursor-pointer ${
                      meal === "mixed"
                        ? "bg-paddy-olive text-white border-paddy-olive"
                        : "bg-sandstone-courtyard/50 text-earthy-teak border-transparent hover:border-earthy-teak/25"
                    }`}
                  >
                    Veg + Gavran Non-Veg
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Right: Live Quote Summary Panel */}
          <div className="lg:col-span-5 bg-starlit-banyan-night text-warm-khadi-ivory rounded-xl p-7 flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-warm-khadi-ivory/15 pb-3">
                <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-marigold-dusk">
                  Stay Summary
                </span>
                <span className="font-mono-label text-[11px] text-warm-khadi-ivory/70">
                  {checkInDate}
                </span>
              </div>

              <div className="space-y-2 text-[13px] text-warm-khadi-ivory/80">
                <div className="flex justify-between">
                  <span>Package</span>
                  <span className="text-warm-khadi-ivory font-medium">
                    {currentPkg.name}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Accommodation</span>
                  <span className="text-warm-khadi-ivory font-medium">
                    {selectedPkg === "day"
                      ? "Day Lawn & Pool"
                      : isAC
                      ? "AC Cottage"
                      : "Non-AC Cottage"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Guests</span>
                  <span className="text-warm-khadi-ivory font-medium">
                    {adults} Adults{childText}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Kitchen Plan</span>
                  <span className="text-warm-khadi-ivory font-medium">
                    {meal === "veg" ? "Pure Veg" : "Veg + Non-Veg"}
                  </span>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-warm-khadi-ivory/15 space-y-5">
              <div>
                <span className="text-[11px] uppercase tracking-[0.1em] text-warm-khadi-ivory/60 block">
                  Estimated Total
                </span>
                <span
                  ref={totalRef}
                  className="font-editorial text-[44px] leading-none text-warm-khadi-ivory tabular-nums block mt-1"
                >
                  ₹{total.toLocaleString("en-IN")}
                </span>
              </div>

              <div className="flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setBookingRef(null);
                    setErrorMsg(null);
                    setModalOpen(true);
                  }}
                  className="w-full py-3.5 rounded-lg bg-sunset-terracotta text-white text-[13px] font-semibold uppercase tracking-[0.06em] hover:bg-primary transition-colors cursor-pointer"
                >
                  Reserve Your Stay
                </button>
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-3 rounded-lg border border-warm-khadi-ivory/25 text-warm-khadi-ivory text-[13px] font-medium text-center hover:bg-warm-khadi-ivory/10 transition-colors"
                >
                  Send Quote on WhatsApp →
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Direct Reservation Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-starlit-banyan-night/65 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg bg-warm-khadi-ivory rounded-xl shadow-2xl border border-earthy-teak/20 overflow-hidden">
            <div className="px-6 py-4 bg-sandstone-courtyard flex items-center justify-between border-b border-earthy-teak/15">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-sunset-terracotta">
                  Direct Estate Reservation
                </p>
                <h3 className="font-editorial text-[24px] text-roasted-tamarind leading-tight">
                  {currentPkg.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded hover:bg-earthy-teak/10 text-earthy-teak cursor-pointer"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            {bookingRef ? (
              <div className="p-8 flex flex-col items-center text-center gap-4">
                <div className="w-12 h-12 rounded-full bg-paddy-olive/15 text-paddy-olive flex items-center justify-center">
                  <span className="material-symbols-outlined text-[28px]">
                    check_circle
                  </span>
                </div>
                <h4 className="font-editorial text-[26px] text-roasted-tamarind">
                  Booking Request Logged
                </h4>
                <p className="text-[14px] text-earthy-teak max-w-sm">
                  Reference{" "}
                  <strong className="text-roasted-tamarind">{bookingRef}</strong>{" "}
                  is now in the Saanj Estate Ledger. Our host family will
                  confirm your cottage on WhatsApp.
                </p>
                <div className="flex gap-3 w-full pt-2">
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 py-3 rounded-lg bg-paddy-olive text-white text-[13px] font-semibold text-center"
                  >
                    Send on WhatsApp
                  </a>
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="flex-1 py-3 rounded-lg bg-starlit-banyan-night text-warm-khadi-ivory text-[13px] font-semibold cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleConfirmBooking} className="p-6 space-y-4">
                <div className="bg-sandstone-courtyard/60 rounded-lg p-3 flex items-center justify-between text-[13px]">
                  <span>
                    {checkInDate} · {adults}A{" "}
                    {children > 0 ? `+ ${children}C` : ""} ·{" "}
                    {isAC ? "AC" : "Non-AC"}
                  </span>
                  <strong className="text-[16px] font-editorial">
                    ₹{total.toLocaleString("en-IN")}
                  </strong>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-earthy-teak mb-1">
                    Full Name *
                  </label>
                  <input
                    required
                    type="text"
                    value={guestName}
                    onChange={(e) => setGuestName(e.target.value)}
                    placeholder="e.g. Rohan Kulkarni"
                    className="w-full px-3.5 py-2 rounded-lg bg-white border border-earthy-teak/25 text-[14px] focus:outline-none focus:border-sunset-terracotta"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-earthy-teak mb-1">
                      WhatsApp Mobile *
                    </label>
                    <input
                      required
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98201 00000"
                      className="w-full px-3.5 py-2 rounded-lg bg-white border border-earthy-teak/25 text-[14px] focus:outline-none focus:border-sunset-terracotta"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-earthy-teak mb-1">
                      Email (Optional)
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="rohan@example.com"
                      className="w-full px-3.5 py-2 rounded-lg bg-white border border-earthy-teak/25 text-[14px] focus:outline-none focus:border-sunset-terracotta"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-earthy-teak mb-1">
                    City
                  </label>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-lg bg-white border border-earthy-teak/25 text-[14px] focus:outline-none focus:border-sunset-terracotta"
                  />
                </div>

                {errorMsg && (
                  <p className="text-[13px] text-error font-medium">
                    {errorMsg}
                  </p>
                )}

                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="px-4 py-2 rounded-lg text-[13px] font-medium text-earthy-teak hover:bg-sandstone-courtyard cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-6 py-2.5 rounded-lg bg-sunset-terracotta text-white text-[13px] font-semibold hover:bg-primary transition-colors cursor-pointer disabled:opacity-60"
                  >
                    {submitting ? "Reserving..." : "Confirm Booking Request"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
