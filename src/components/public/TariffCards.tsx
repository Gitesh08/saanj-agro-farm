"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import type { PackageRate } from "@/lib/types";

interface TariffCardsProps {
  packages: PackageRate[];
  initialCheckIn?: string;
  initialAdults?: number;
}

function getInclusionIcon(label: string): string {
  const l = label.toLowerCase();
  if (l.includes("breakfast") || l.includes("poha")) return "bakery_dining";
  if (l.includes("tea") || l.includes("chai")) return "local_cafe";
  if (l.includes("pool") || l.includes("rain")) return "pool";
  if (l.includes("bonfire")) return "local_fire_department";
  if (l.includes("dinner")) return "restaurant";
  if (l.includes("lunch") || l.includes("meal") || l.includes("kitchen"))
    return "soup_kitchen";
  if (l.includes("checkout")) return "schedule";
  if (l.includes("cottage")) return "bed";
  if (l.includes("estate")) return "park";
  return "check_circle";
}

export default function TariffCards({ packages }: TariffCardsProps) {
  const defaultIdx = Math.max(
    0,
    packages.findIndex((p) => p.id === "overnight")
  );
  const [activeIdx, setActiveIdx] = useState(defaultIdx);
  const folioRef = useRef<HTMLDivElement>(null);

  const activePkg = packages[activeIdx] || packages[0];

  useEffect(() => {
    if (!folioRef.current) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.fromTo(
      folioRef.current,
      { opacity: 0.45, y: 8 },
      { opacity: 1, y: 0, duration: 0.35, ease: "power2.out" }
    );
  }, [activeIdx]);

  if (!activePkg) return null;

  const isBuyout = activePkg.id === "buyout";
  const waMsg = `Hi Saanj Agro Tourism! I'd like to book the ${activePkg.name} package.`;
  const waUrl = `https://wa.me/919800000000?text=${encodeURIComponent(waMsg)}`;

  return (
    <section
      id="tariffs"
      className="gsap-reveal w-full max-w-6xl mx-auto px-5 sm:px-6 lg:px-12 py-16 lg:py-24"
    >
      {/* Editorial Section Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-8 border-b border-earthy-teak/15 mb-8 lg:mb-10">
        <div>
          <p className="font-mono-label text-[11px] uppercase tracking-[0.14em] text-sunset-terracotta mb-2 flex items-center gap-1.5">
            <span className="material-symbols-outlined text-[15px]">
              payments
            </span>
            <span>Tariff Folio</span>
          </p>
          <h2 className="font-editorial text-[32px] sm:text-[42px] leading-[1.1] tracking-[-0.015em] text-roasted-tamarind font-normal">
            Stays &amp; Seasonal Tariffs
          </h2>
        </div>
        <p className="text-[14px] text-earthy-teak max-w-sm">
          All-inclusive farmstead hospitality with chulha meals, pool, and
          orchards included with every stay.
        </p>
      </div>

      {/* Mobile Compact Stay Switcher (2x2 clean pill selector) */}
      <div className="grid grid-cols-2 gap-2 mb-5 lg:hidden">
        {packages.map((pkg, idx) => {
          const active = idx === activeIdx;
          return (
            <button
              key={pkg.id}
              type="button"
              onClick={() => setActiveIdx(idx)}
              className={`p-3 rounded-xl text-left border transition-all cursor-pointer ${
                active
                  ? "bg-starlit-banyan-night text-warm-khadi-ivory border-starlit-banyan-night"
                  : "bg-sandstone-courtyard/60 text-roasted-tamarind border-earthy-teak/15"
              }`}
            >
              <div className="flex items-center justify-between">
                <span
                  className={`font-mono-label text-[10px] ${
                    active ? "text-marigold-dusk" : "text-earthy-teak"
                  }`}
                >
                  0{idx + 1}
                </span>
                <span className="font-mono-label text-[11px] font-semibold">
                  ₹{pkg.weekdayTariff.toLocaleString("en-IN")}
                </span>
              </div>
              <div className="text-[13px] font-medium mt-1 truncate">
                {pkg.name}
              </div>
            </button>
          );
        })}
      </div>

      {/* Desktop Luxury 12-Col Folio Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        {/* Left (5 cols): Editorial Stay Menu */}
        <div className="hidden lg:flex lg:col-span-5 flex-col justify-between border-y border-earthy-teak/15 divide-y divide-earthy-teak/15">
          {packages.map((pkg, idx) => {
            const active = idx === activeIdx;
            return (
              <button
                key={pkg.id}
                type="button"
                onClick={() => setActiveIdx(idx)}
                className={`group flex-1 px-4 py-5 text-left flex items-center justify-between gap-4 transition-colors cursor-pointer ${
                  active
                    ? "bg-sandstone-courtyard/80"
                    : "hover:bg-sandstone-courtyard/35"
                }`}
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <span
                    className={`font-mono-label text-[11px] mt-1 ${
                      active
                        ? "text-sunset-terracotta font-semibold"
                        : "text-earthy-teak/70"
                    }`}
                  >
                    0{idx + 1}
                  </span>
                  <div className="min-w-0">
                    <div className="font-editorial text-[24px] leading-tight text-roasted-tamarind">
                      {pkg.name}
                    </div>
                    <div className="font-mono-label text-[11px] text-earthy-teak mt-1">
                      {pkg.subtitle} · {pkg.capacityNote}
                    </div>
                  </div>
                </div>

                <div className="text-right shrink-0 flex items-center gap-3">
                  <div>
                    <div className="font-editorial text-[22px] text-roasted-tamarind tabular-nums">
                      ₹{pkg.weekdayTariff.toLocaleString("en-IN")}
                    </div>
                    <div className="font-mono-label text-[10px] text-earthy-teak uppercase">
                      {pkg.id === "day" ? "/ adult" : "/ night"}
                    </div>
                  </div>
                  <span
                    className={`material-symbols-outlined text-[18px] transition-transform ${
                      active
                        ? "text-sunset-terracotta translate-x-0.5"
                        : "text-earthy-teak/40 group-hover:text-earthy-teak"
                    }`}
                  >
                    arrow_forward
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Right (7 cols on desktop, full width on mobile): Luxury Folio Card */}
        <div
          ref={folioRef}
          className={`lg:col-span-7 rounded-2xl p-6 sm:p-9 lg:p-10 flex flex-col justify-between gap-7 border ${
            isBuyout
              ? "bg-starlit-banyan-night text-warm-khadi-ivory border-starlit-banyan-night"
              : "bg-white/90 text-roasted-tamarind border-earthy-teak/15 shadow-[0_4px_24px_rgba(35,27,21,0.05)]"
          }`}
        >
          {/* Top Metadata & Title */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 pb-5 border-b border-current/10">
              <span
                className={`font-mono-label text-[11px] uppercase tracking-[0.12em] font-semibold ${
                  isBuyout ? "text-marigold-dusk" : "text-paddy-olive"
                }`}
              >
                0{activeIdx + 1} · {activePkg.subtitle}
              </span>
              <span
                className={`font-mono-label text-[11px] px-3 py-1 rounded-full border ${
                  isBuyout
                    ? "border-warm-khadi-ivory/20 text-warm-khadi-ivory/85"
                    : "border-earthy-teak/20 text-earthy-teak bg-warm-khadi-ivory/70"
                }`}
              >
                {activePkg.capacityNote}
              </span>
            </div>

            <div className="pt-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <h3 className="font-editorial text-[32px] sm:text-[38px] leading-[1.1] font-normal">
                  {activePkg.name}
                </h3>
                <p
                  className={`text-[13px] mt-1.5 ${
                    isBuyout ? "text-warm-khadi-ivory/70" : "text-earthy-teak"
                  }`}
                >
                  {isBuyout
                    ? "Exclusive 6-acre estate reservation for milestone gatherings"
                    : activePkg.id === "day"
                    ? "Full-day orchard, pool & chulha picnic (9 AM – 6 PM)"
                    : "Overnight cottage stay with all home-cooked chulha meals"}
                </p>
              </div>

              <div className="sm:text-right shrink-0">
                <span
                  className={`font-mono-label text-[10px] uppercase tracking-wider block ${
                    isBuyout ? "text-marigold-dusk" : "text-earthy-teak"
                  }`}
                >
                  Weekday Starting
                </span>
                <div className="flex items-baseline sm:justify-end gap-1.5">
                  <span className="font-editorial text-[42px] sm:text-[48px] leading-none tabular-nums">
                    ₹{activePkg.weekdayTariff.toLocaleString("en-IN")}
                  </span>
                  <span
                    className={`text-[12px] ${
                      isBuyout
                        ? "text-warm-khadi-ivory/70"
                        : "text-earthy-teak"
                    }`}
                  >
                    {isBuyout
                      ? "/ night"
                      : activePkg.id === "day"
                      ? "/ adult"
                      : "/ 2 adults"}
                  </span>
                </div>
              </div>
            </div>

            {/* Clean Hairline Tariff Breakdown Strip */}
            <div
              className={`grid grid-cols-3 gap-3 mt-6 py-4 border-y ${
                isBuyout
                  ? "border-warm-khadi-ivory/15"
                  : "border-earthy-teak/15"
              }`}
            >
              <div>
                <span
                  className={`font-mono-label text-[10px] uppercase block ${
                    isBuyout ? "text-warm-khadi-ivory/60" : "text-earthy-teak"
                  }`}
                >
                  Weekend Rate
                </span>
                <span className="font-editorial text-[20px] tabular-nums">
                  ₹{activePkg.weekendTariff.toLocaleString("en-IN")}
                </span>
              </div>
              <div>
                <span
                  className={`font-mono-label text-[10px] uppercase block ${
                    isBuyout ? "text-warm-khadi-ivory/60" : "text-earthy-teak"
                  }`}
                >
                  Child (5–10y)
                </span>
                <span className="font-editorial text-[20px] tabular-nums">
                  {isBuyout
                    ? "Included"
                    : `₹${activePkg.childBase.toLocaleString("en-IN")}`}
                </span>
              </div>
              <div>
                <span
                  className={`font-mono-label text-[10px] uppercase block ${
                    isBuyout ? "text-warm-khadi-ivory/60" : "text-earthy-teak"
                  }`}
                >
                  AC Cottage
                </span>
                <span className="font-editorial text-[20px] tabular-nums">
                  {activePkg.acAddon > 0
                    ? `+₹${activePkg.acAddon}`
                    : "Included"}
                </span>
              </div>
            </div>

            {/* 2-Col Inclusions */}
            <div className="mt-6">
              <span
                className={`font-mono-label text-[10px] uppercase tracking-[0.1em] block mb-3 ${
                  isBuyout ? "text-warm-khadi-ivory/65" : "text-earthy-teak"
                }`}
              >
                Included in this package
              </span>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[14px]">
                {activePkg.inclusions.map((item) => (
                  <li key={item} className="flex items-center gap-2.5">
                    <span
                      className={`material-symbols-outlined text-[18px] ${
                        isBuyout ? "text-marigold-dusk" : "text-paddy-olive"
                      }`}
                    >
                      {getInclusionIcon(item)}
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Action */}
          <div className="pt-2">
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={`w-full py-3.5 px-6 rounded-lg text-[13px] font-semibold uppercase tracking-[0.06em] transition-colors flex items-center justify-center gap-2 ${
                isBuyout
                  ? "bg-sunset-terracotta text-white hover:bg-primary"
                  : "bg-starlit-banyan-night text-warm-khadi-ivory hover:bg-roasted-tamarind"
              }`}
            >
              <span>
                Reserve {isBuyout ? "Group Plan" : activePkg.name}
              </span>
              <span className="material-symbols-outlined text-[17px]">
                arrow_forward
              </span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
