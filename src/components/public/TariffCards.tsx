"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import type { PackageRate } from "@/lib/types";

gsap.registerPlugin(ScrollTrigger);

interface TariffCardsProps {
  packages: PackageRate[];
  initialCheckIn?: string;
  initialAdults?: number;
}

function getInclusionIcon(label: string): string {
  const l = label.toLowerCase();
  if (l.includes("pickup") || l.includes("boisar")) return "airport_shuttle";
  if (l.includes("seafood") || l.includes("dinner")) return "set_meal";
  if (l.includes("lunch")) return "restaurant";
  if (l.includes("wood") || l.includes("stove") || l.includes("chulha"))
    return "outdoor_grill";
  if (l.includes("breakfast") || l.includes("tea") || l.includes("chai"))
    return "local_cafe";
  if (l.includes("pool")) return "pool";
  if (l.includes("rain") || l.includes("dance")) return "water_drop";
  if (l.includes("bonfire") || l.includes("camp") || l.includes("fire"))
    return "local_fire_department";
  if (l.includes("room") || l.includes("cottage") || l.includes("ac"))
    return "bed";
  if (l.includes("meal")) return "soup_kitchen";
  return "check_circle";
}

export default function TariffCards({ packages }: TariffCardsProps) {
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!sectionRef.current) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();

      mm.add("(min-width: 768px)", () => {
        const cards = gsap.utils.toArray<HTMLElement>(".tariff-card");
        cards.forEach((card, idx) => {
          gsap.from(card, {
            x: idx % 2 === 0 ? -24 : 24,
            opacity: 0,
            duration: 0.75,
            ease: "power3.out",
            clearProps: "transform,opacity",
            scrollTrigger: {
              trigger: sectionRef.current,
              start: "top 95%",
              once: true,
            },
          });
        });
      });

      mm.add("(max-width: 767px)", () => {
        gsap.from(".tariff-card", {
          y: 24,
          opacity: 0,
          duration: 0.65,
          stagger: 0.14,
          ease: "power3.out",
          clearProps: "transform,opacity",
          scrollTrigger: {
            trigger: sectionRef.current,
            start: "top 95%",
            once: true,
          },
        });
      });

      gsap.from(".tariff-inclusion-item", {
        y: 10,
        opacity: 0,
        duration: 0.45,
        stagger: 0.035,
        ease: "power2.out",
        clearProps: "transform,opacity",
        scrollTrigger: {
          trigger: sectionRef.current,
          start: "top 92%",
          once: true,
        },
      });
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  if (!packages || packages.length === 0) return null;

  return (
    <section
      ref={sectionRef}
      id="tariffs"
      className="w-full max-w-6xl mx-auto px-5 sm:px-6 lg:px-12 py-16 lg:py-24"
    >
      {/* Editorial Section Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-8 border-b border-earthy-teak/15 mb-8 lg:mb-12">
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
        <p className="text-[14px] text-earthy-teak max-w-sm leading-relaxed">
          Home-cooked meals on the wood stove, pool access, and rain dance
          included across both packages.
        </p>
      </div>

      {/* Clean 2-Card Editorial Comparison (Zero Redundancy, Mobile-First) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8 items-stretch">
        {packages.map((pkg, idx) => {
          const isFeatured = pkg.id === "overnight";
          const waMsg = `Hi Saanj Agro Tourism! I'd like to book the ${pkg.name} package (₹${pkg.weekdayTariff.toLocaleString("en-IN")}/person).`;
          const waUrl = `https://wa.me/919022090230?text=${encodeURIComponent(
            waMsg
          )}`;

          return (
            <article
              key={pkg.id}
              className={`tariff-card rounded-2xl p-6 sm:p-8 lg:p-9 flex flex-col justify-between gap-7 transition-transform duration-300 hover:-translate-y-0.5 ${
                isFeatured
                  ? "bg-starlit-banyan-night text-warm-khadi-ivory border border-starlit-banyan-night shadow-[0_14px_38px_rgba(35,27,21,0.14)]"
                  : "bg-white/95 text-roasted-tamarind border border-earthy-teak/15 shadow-[0_4px_24px_rgba(35,27,21,0.04)]"
              }`}
            >
              <div>
                {/* Top Metadata Row */}
                <div className="flex items-center justify-between gap-3 pb-4 border-b border-current/12">
                  <span
                    className={`font-mono-label text-[11px] uppercase tracking-[0.12em] font-semibold ${
                      isFeatured ? "text-marigold-dusk" : "text-paddy-olive"
                    }`}
                  >
                    0{idx + 1} · {pkg.id === "day" ? "Day Visit" : "Overnight"}
                  </span>
                  <span
                    className={`font-mono-label text-[11px] px-3 py-1 rounded-full border ${
                      isFeatured
                        ? "border-warm-khadi-ivory/20 text-warm-khadi-ivory/90 bg-white/5"
                        : "border-earthy-teak/20 text-earthy-teak bg-warm-khadi-ivory/70"
                    }`}
                  >
                    {pkg.subtitle}
                  </span>
                </div>

                {/* Title + Price */}
                <div className="pt-6 pb-6 border-b border-current/12 flex flex-col gap-3">
                  <h3 className="font-editorial text-[30px] sm:text-[36px] leading-[1.08] font-normal">
                    {pkg.name}
                  </h3>

                  <div className="flex items-baseline gap-1.5">
                    <span className="font-editorial text-[42px] sm:text-[46px] leading-none tabular-nums">
                      ₹{pkg.weekdayTariff.toLocaleString("en-IN")}
                    </span>
                    <span
                      className={`text-[13px] ${
                        isFeatured
                          ? "text-warm-khadi-ivory/70"
                          : "text-earthy-teak"
                      }`}
                    >
                      / person
                    </span>
                  </div>

                  <p
                    className={`text-[13px] leading-relaxed ${
                      isFeatured
                        ? "text-warm-khadi-ivory/75"
                        : "text-earthy-teak"
                    }`}
                  >
                    {pkg.id === "day"
                      ? "Full-day orchard, swimming pool, rain dance & wood-stove meals."
                      : "24-hour AC stay (4 guests/room) with seafood dinner, campfire & Boisar pickup/drop."}
                  </p>
                </div>

                {/* Clean Inclusions List */}
                <div className="pt-6">
                  <span
                    className={`font-mono-label text-[10px] uppercase tracking-[0.12em] block mb-3.5 ${
                      isFeatured
                        ? "text-warm-khadi-ivory/60"
                        : "text-earthy-teak"
                    }`}
                  >
                    What&apos;s Included
                  </span>
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-y-3 gap-x-4 text-[13.5px]">
                    {pkg.inclusions.map((item) => (
                      <li key={item} className="tariff-inclusion-item flex items-center gap-2.5">
                        <span
                          className={`material-symbols-outlined text-[18px] shrink-0 ${
                            isFeatured
                              ? "text-marigold-dusk"
                              : "text-paddy-olive"
                          }`}
                        >
                          {getInclusionIcon(item)}
                        </span>
                        <span className="leading-snug">{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Single Clean Reserve CTA */}
              <div className="pt-2">
                <a
                  href={waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`group w-full py-3.5 px-6 rounded-xl text-[13px] font-semibold uppercase tracking-[0.06em] transition-colors flex items-center justify-center gap-2 ${
                    isFeatured
                      ? "bg-sunset-terracotta text-white hover:bg-primary"
                      : "bg-starlit-banyan-night text-warm-khadi-ivory hover:bg-roasted-tamarind"
                  }`}
                >
                  <span>Reserve {pkg.name}</span>
                  <span className="material-symbols-outlined text-[17px] transition-transform duration-200 group-hover:translate-x-1">
                    arrow_forward
                  </span>
                </a>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
