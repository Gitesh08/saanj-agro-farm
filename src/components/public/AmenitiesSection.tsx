"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

const AMENITIES = [
  {
    icon: "pool",
    color: "text-sky-600",
    title: "SWIM & SPLASH",
    desc: "Freshwater pool & rain dance",
  },
  {
    icon: "wifi",
    color: "text-sky-700",
    title: "WI-FI",
    desc: "High-speed Wi-Fi across stay",
  },
  {
    icon: "local_parking",
    color: "text-earthy-teak",
    title: "PARKING",
    desc: "Secured lot for cars & buses",
  },
  {
    icon: "park",
    color: "text-paddy-olive",
    title: "COCONUT VALLEY",
    desc: "Lush coconut groves & lawns",
  },
  {
    icon: "local_fire_department",
    color: "text-amber-600",
    title: "CAMPFIRE NIGHTS",
    desc: "Wood fire & stargazing",
  },
  {
    icon: "airport_shuttle",
    color: "text-paddy-olive",
    title: "STATION PICKUP",
    desc: "Boisar Stn pickup & drop",
  },
  {
    icon: "beach_access",
    color: "text-marigold-dusk",
    title: "BEACH NEARBY",
    desc: "2 min to Nandgaon shore",
  },
  {
    icon: "soup_kitchen",
    color: "text-sunset-terracotta",
    title: "CHULHA DINING",
    desc: "Home-cooked farm meals",
  },
];

export default function AmenitiesSection() {
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!sectionRef.current) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const ctx = gsap.context(() => {
      gsap.from(".amenity-header-item", {
        y: 18,
        opacity: 0,
        duration: 0.6,
        stagger: 0.08,
        ease: "power3.out",
        clearProps: "transform,opacity",
        scrollTrigger: {
          trigger: sectionRef.current,
          start: "top 95%",
          once: true,
        },
      });

      gsap.from(".amenity-item", {
        y: 20,
        scale: 0.95,
        opacity: 0,
        duration: 0.55,
        stagger: 0.05,
        ease: "power3.out",
        clearProps: "transform,opacity",
        scrollTrigger: {
          trigger: ".amenity-grid",
          start: "top 95%",
          once: true,
        },
      });
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={sectionRef}
      id="amenities"
      className="w-full max-w-6xl mx-auto px-5 sm:px-6 lg:px-10 py-16 lg:py-24"
    >
      {/* Centered Editorial Header */}
      <div className="text-center max-w-xl mx-auto mb-10 lg:mb-12">
        <p className="amenity-header-item font-mono-label text-[11px] uppercase tracking-[0.16em] text-paddy-olive font-semibold mb-2">
          Farmstead Comforts
        </p>
        <h2 className="amenity-header-item font-editorial text-[32px] sm:text-[42px] leading-[1.12] tracking-[-0.015em] text-roasted-tamarind font-normal">
          Simple Pleasures &amp; Everyday Essentials
        </h2>
        <p className="amenity-header-item text-[14px] sm:text-[15px] text-earthy-teak mt-2.5 leading-relaxed">
          From freshwater dips and wood-fired meals to quiet coastal breezes
          near Nandgaon.
        </p>
      </div>

      {/* Mobile: 2-column individual cards | Desktop: 1 unified 8-column bar with light vertical separators */}
      <div className="amenity-grid grid grid-cols-2 gap-3.5 lg:gap-0 lg:grid-cols-8 lg:bg-white/95 lg:rounded-2xl lg:border lg:border-earthy-teak/12 lg:shadow-[0_2px_12px_rgba(35,27,21,0.04)] lg:py-6">
        {AMENITIES.map((item) => (
          <div
            key={item.title}
            className="amenity-item group flex flex-col items-center text-center p-4 sm:p-5 lg:px-3 lg:py-2 rounded-2xl lg:rounded-none bg-white/90 lg:bg-transparent border border-earthy-teak/12 lg:border-y-0 lg:border-r-0 lg:border-l lg:border-dashed lg:border-earthy-teak/20 lg:first:border-l-0 shadow-[0_1px_4px_rgba(35,27,21,0.04)] lg:shadow-none"
          >
            <div className="w-10 h-10 rounded-full bg-warm-khadi-ivory flex items-center justify-center mb-3 transition-transform duration-300 group-hover:-translate-y-1">
              <span
                className={`material-symbols-outlined text-[24px] ${item.color}`}
              >
                {item.icon}
              </span>
            </div>
            <h3 className="font-jakarta text-[11px] font-bold uppercase tracking-[0.04em] text-roasted-tamarind leading-tight">
              {item.title}
            </h3>
            <p className="font-mono-label text-[10px] text-earthy-teak mt-1.5 leading-snug">
              {item.desc}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
