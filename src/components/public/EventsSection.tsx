"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import type { GallerySlot } from "@/lib/types";
import Icon from "./Icon";
import { NewTab } from "./A11y";
import { describePhoto } from "@/lib/photoAlt";

gsap.registerPlugin(ScrollTrigger);

interface EventsSectionProps {
  gallerySlots: GallerySlot[];
}

const EVENT_WA_URL = `https://wa.me/919022090230?text=${encodeURIComponent(
  "Hi Saanj Agro Tourism! I'd like to enquire about hosting a Birthday, Corporate Retreat, or Family Function at the resort."
)}`;

function SaanjCoconutEmblem() {
  return (
    <svg
      viewBox="0 0 180 180"
      fill="none"
      aria-hidden="true"
      className="w-28 h-28 sm:w-36 sm:h-36 drop-shadow-[0_12px_20px_rgba(0,0,0,0.35)] pointer-events-none select-none"
    >
      <defs>
        <radialGradient id="saanj-whole-coco" cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#B8D46B" />
          <stop offset="55%" stopColor="#7A9C3E" />
          <stop offset="100%" stopColor="#445C22" />
        </radialGradient>
        <radialGradient id="saanj-shell" cx="40%" cy="35%" r="70%">
          <stop offset="0%" stopColor="#8B5A3C" />
          <stop offset="70%" stopColor="#5C3822" />
          <stop offset="100%" stopColor="#3B2213" />
        </radialGradient>
        <radialGradient id="saanj-meat" cx="45%" cy="40%" r="65%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="80%" stopColor="#F5EFE3" />
          <stop offset="100%" stopColor="#E3D9C6" />
        </radialGradient>
        <radialGradient id="saanj-water" cx="40%" cy="35%" r="70%">
          <stop offset="0%" stopColor="#F4FAF9" />
          <stop offset="100%" stopColor="#CFE3DF" />
        </radialGradient>
      </defs>

      {/* Whole Tender Green Coconut */}
      <g>
        <path
          d="M74 52 C44 54, 24 78, 26 108 C28 136, 52 154, 78 152 C104 150, 122 128, 120 100 C118 72, 98 50, 74 52 Z"
          fill="url(#saanj-whole-coco)"
        />
        {/* Stem Calyx */}
        <path
          d="M62 53 C68 46, 82 46, 88 53 C82 58, 68 58, 62 53 Z"
          fill="#4A5D28"
        />
        <path
          d="M68 50 C71 42, 79 42, 82 50"
          stroke="#3A4A1E"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        {/* Subtle Specular Shine */}
        <ellipse
          cx="54"
          cy="82"
          rx="10"
          ry="16"
          transform="rotate(-22 54 82)"
          fill="#FFFFFF"
          opacity="0.22"
        />
      </g>

      {/* Halved Coconut Cross-Section */}
      <g transform="translate(64, 70)">
        {/* Outer Husk Rim */}
        <circle cx="54" cy="54" r="44" fill="url(#saanj-shell)" />
        {/* Crisp White Coconut Flesh */}
        <circle cx="54" cy="54" r="37" fill="url(#saanj-meat)" />
        {/* Inner Cavity Shadow */}
        <circle cx="54" cy="54" r="26" fill="url(#saanj-water)" />
        {/* Tender Water Shimmer */}
        <path
          d="M37 48 A19 19 0 0 1 64 38"
          stroke="#FFFFFF"
          strokeWidth="2.5"
          strokeLinecap="round"
          opacity="0.85"
        />
        <circle cx="44" cy="64" r="2.2" fill="#FFFFFF" opacity="0.7" />
      </g>
    </svg>
  );
}

export default function EventsSection({ gallerySlots }: EventsSectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const emblemRef = useRef<HTMLDivElement>(null);

  const heroPhoto =
    gallerySlots.find((s) => s.id === "slot-06")?.url ||
    gallerySlots.find((s) => s.id === "slot-03")?.url ||
    gallerySlots[0]?.url ||
    "";

  useEffect(() => {
    if (!sectionRef.current) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const ctx = gsap.context(() => {
      gsap.from(".events-banner-card", {
        y: 24,
        scale: 0.985,
        duration: 0.7,
        ease: "power3.out",
        clearProps: "transform",
        scrollTrigger: {
          trigger: sectionRef.current,
          start: "top 95%",
          once: true,
        },
      });

      gsap.from(".events-stagger", {
        y: 16,
        opacity: 0,
        duration: 0.6,
        stagger: 0.08,
        ease: "power3.out",
        clearProps: "transform,opacity",
        scrollTrigger: {
          trigger: sectionRef.current,
          start: "top 92%",
          once: true,
        },
      });

      if (emblemRef.current) {
        gsap.fromTo(
          emblemRef.current,
          { y: 12, rotate: -4 },
          {
            y: -8,
            rotate: 3,
            ease: "none",
            scrollTrigger: {
              trigger: sectionRef.current,
              start: "top bottom",
              end: "bottom top",
              scrub: 0.8,
            },
          }
        );
      }
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={sectionRef}
      id="events"
      className="w-full max-w-6xl mx-auto px-5 sm:px-6 lg:px-12 py-14 lg:py-20"
    >
      <div className="on-dark events-banner-card relative rounded-3xl bg-[#1A211C] text-warm-khadi-ivory shadow-[0_18px_48px_rgba(26,33,28,0.18)] border border-white/10 overflow-visible">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch rounded-3xl overflow-hidden">
          {/* Left Photo with Seamless Dark Blend */}
          <div className="relative h-64 sm:h-72 lg:h-auto lg:min-h-[340px] lg:col-span-5 bg-[#1A211C]">
            {heroPhoto && (
              <img
                src={heroPhoto}
                alt={describePhoto(heroPhoto, "A gathering at Saanj Agro Tourism Resort")}
                loading="lazy"
                className="w-full h-full object-cover object-center"
              />
            )}
            {/* Desktop horizontal blend into #1A211C */}
            <div className="hidden lg:block absolute inset-0 bg-gradient-to-r from-transparent via-[#1A211C]/45 to-[#1A211C]" />
            {/* Mobile bottom blend into #1A211C (keeps upper photo clear) */}
            <div className="lg:hidden absolute inset-0 bg-gradient-to-t from-[#1A211C] via-[#1A211C]/15 via-30% to-transparent" />
          </div>

          {/* Right Content Column */}
          <div className="lg:col-span-7 p-6 pt-5 sm:p-10 lg:py-12 lg:pr-16 lg:pl-6 flex flex-col justify-center gap-5 relative z-10">
            <div className="space-y-3">
              <p className="events-stagger font-mono-label text-[0.75rem] uppercase tracking-[0.14em] text-marigold-dusk flex items-center gap-1.5">
                <Icon name="auto_awesome" className="text-[0.9375rem]" />
                <span>Private Celebrations</span>
              </p>

              <h2 className="events-stagger font-editorial text-[1.875rem] sm:text-[2.375rem] leading-[1.12] text-warm-khadi-ivory font-normal">
                Host Birthdays, Retreats &amp; Family Functions
              </h2>

              <p className="events-stagger text-[0.875rem] sm:text-[0.9375rem] text-warm-khadi-ivory/75 leading-relaxed max-w-xl">
                Reserve our coconut valley lawns for milestone birthdays,
                corporate offsites, and intimate family gatherings with custom
                wood-stove dining.
              </p>
            </div>

            {/* Clean Action Button (Left-aligned with gap from vector on mobile) */}
            <div className="events-stagger pt-2 pb-1 pr-28 sm:pr-32">
              <a
                href={EVENT_WA_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="group inline-flex items-center justify-center gap-2 px-5 sm:px-6 py-3 rounded-lg bg-terracotta-ink hover:bg-terracotta-deep text-white text-[0.75rem] sm:text-[0.8125rem] font-semibold uppercase tracking-[0.06em] transition-colors whitespace-nowrap"
              >
                <span>Event Enquiry<NewTab /></span>
                <Icon name="arrow_forward" className="text-[1.0625rem] transition-transform duration-200 group-hover:translate-x-1" />
              </a>
            </div>
          </div>
        </div>

        {/* Detailed Overlapping Coconut Vector Emblem */}
        <div
          ref={emblemRef}
          className="absolute -bottom-5 -right-2 sm:-bottom-7 sm:-right-4 z-20"
        >
          <SaanjCoconutEmblem />
        </div>
      </div>
    </section>
  );
}
