"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import gsap from "gsap";
import { readDb } from "@/lib/store";
import type { GallerySlot } from "@/lib/types";
import SaanjWordMark from "./SaanjWordMark";
import CookieNotice from "./CookieNotice";

interface GalleryPageClientProps {
  initialSlots: GallerySlot[];
}

const PIN_ASPECTS = [
  "aspect-[4/5]",
  "aspect-[4/3]",
  "aspect-square",
  "aspect-[3/4]",
  "aspect-[4/3]",
  "aspect-[4/5]",
];

export default function GalleryPageClient({
  initialSlots,
}: GalleryPageClientProps) {
  const [slots, setSlots] = useState<GallerySlot[]>(initialSlots);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const gridRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const sync = () => {
      const db = readDb();
      if (db.gallerySlots?.length) {
        setSlots(db.gallerySlots);
      }
    };
    sync();
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);

  useEffect(() => {
    if (!gridRef.current) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = gsap.context(() => {
      gsap.from(".gallery-pin", {
        y: 16,
        scale: 0.98,
        duration: 0.55,
        stagger: 0.06,
        ease: "power3.out",
        clearProps: "transform",
      });
    }, gridRef);
    return () => ctx.revert();
  }, [slots.length]);

  useEffect(() => {
    if (lightboxIdx === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightboxIdx(null);
      if (e.key === "ArrowRight")
        setLightboxIdx((i) => (i === null ? null : (i + 1) % slots.length));
      if (e.key === "ArrowLeft")
        setLightboxIdx((i) =>
          i === null ? null : (i - 1 + slots.length) % slots.length
        );
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightboxIdx, slots.length]);

  const activePhoto = lightboxIdx !== null ? slots[lightboxIdx] : null;

  return (
    <div className="min-h-screen bg-warm-khadi-ivory text-roasted-tamarind font-jakarta">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 bg-warm-khadi-ivory/95 backdrop-blur-md border-b border-roasted-tamarind/10">
        <div className="h-16 max-w-6xl mx-auto px-5 sm:px-6 lg:px-12 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-1">
            <img
              src="/saanj-agro-tourism-logo.webp"
              alt="Saanj Agro Tourism Logo"
              className="h-12 w-auto object-contain"
            />
            <SaanjWordMark className="-ml-0.5 w-16 h-8 bg-roasted-tamarind" />
          </Link>

          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-earthy-teak/25 text-[12px] font-semibold text-roasted-tamarind hover:bg-sandstone-courtyard transition-colors"
            >
              <span className="material-symbols-outlined text-[16px]">
                arrow_back
              </span>
              <span>Back to Home</span>
            </Link>
            <Link
              href="/#tariffs"
              className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-sunset-terracotta text-white text-[12px] font-semibold uppercase tracking-[0.06em] hover:bg-primary transition-colors"
            >
              <span>View Tariffs</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-12 py-10 lg:py-14">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-6 border-b border-earthy-teak/15 mb-7 sm:mb-9">
          <div>
            <p className="font-mono-label text-[11px] uppercase tracking-[0.12em] text-sunset-terracotta mb-1.5 flex items-center gap-1.5">
              <span className="material-symbols-outlined text-[15px]">
                photo_library
              </span>
              <span>Photo Gallery</span>
            </p>
            <h1 className="font-editorial text-[32px] sm:text-[42px] leading-[1.1] tracking-[-0.015em] text-roasted-tamarind font-normal">
              Life at Saanj Agro Resort
            </h1>
          </div>
          <span className="font-mono-label text-[11px] uppercase tracking-wider text-earthy-teak">
            {slots.length} Photos
          </span>
        </div>

        {/* 2-Column Pinterest Masonry (Pure Images, Zero Card Text) */}
        <div
          ref={gridRef}
          className="columns-2 gap-3.5 sm:gap-5 space-y-3.5 sm:space-y-5"
        >
          {slots.map((slot, idx) => (
            <button
              key={slot.id}
              type="button"
              onClick={() => setLightboxIdx(idx)}
              aria-label={`View photo ${idx + 1}`}
              className={`gallery-pin group block w-full break-inside-avoid rounded-2xl overflow-hidden bg-sandstone-courtyard border border-earthy-teak/12 shadow-2xs hover:shadow-md transition-shadow cursor-pointer ${
                PIN_ASPECTS[idx % PIN_ASPECTS.length]
              }`}
            >
              <img
                src={slot.url}
                alt={slot.label}
                loading="lazy"
                className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
              />
            </button>
          ))}
        </div>
      </main>

      {/* Clean Photo Lightbox */}
      {activePhoto && lightboxIdx !== null && (
        <div
          className="fixed inset-0 z-50 bg-starlit-banyan-night/90 backdrop-blur-sm flex items-center justify-center p-4 sm:p-8"
          onClick={() => setLightboxIdx(null)}
        >
          <div
            className="relative max-w-5xl w-full flex flex-col gap-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between text-warm-khadi-ivory">
              <span className="font-mono-label text-[11px] uppercase tracking-wider text-marigold-dusk tabular-nums">
                0{lightboxIdx + 1} / 0{slots.length}
              </span>
              <button
                type="button"
                aria-label="Close photo"
                onClick={() => setLightboxIdx(null)}
                className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
              >
                <span className="material-symbols-outlined text-[22px]">
                  close
                </span>
              </button>
            </div>

            <div className="relative rounded-2xl overflow-hidden bg-black/40 border border-white/10 max-h-[78vh] flex items-center justify-center">
              <img
                src={activePhoto.url}
                alt={activePhoto.label}
                className="max-h-[78vh] w-auto max-w-full object-contain"
              />
              <button
                type="button"
                aria-label="Previous photo"
                onClick={() =>
                  setLightboxIdx((lightboxIdx - 1 + slots.length) % slots.length)
                }
                className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-starlit-banyan-night/80 text-warm-khadi-ivory hover:bg-starlit-banyan-night flex items-center justify-center cursor-pointer"
              >
                <span className="material-symbols-outlined text-[20px]">
                  arrow_back
                </span>
              </button>
              <button
                type="button"
                aria-label="Next photo"
                onClick={() => setLightboxIdx((lightboxIdx + 1) % slots.length)}
                className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-starlit-banyan-night/80 text-warm-khadi-ivory hover:bg-starlit-banyan-night flex items-center justify-center cursor-pointer"
              >
                <span className="material-symbols-outlined text-[20px]">
                  arrow_forward
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
      <CookieNotice />
    </div>
  );
}
