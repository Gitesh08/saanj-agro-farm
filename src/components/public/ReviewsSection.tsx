"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";

const GUEST_REVIEWS = [
  {
    name: "Sneha & Rohan Deshpande",
    origin: "Thane, Maharashtra",
    stayType: "Overnight Farm Stay",
    rating: "5.0",
    quote:
      "The quietest weekend we have had all year. The chulha jowar bhakri and Gavran chicken tasted like home, and the hosts checked on us like family.",
  },
  {
    name: "Anirudh Kulkarni",
    origin: "Borivali, Mumbai",
    stayType: "Family Group (12 Pax)",
    rating: "4.8",
    quote:
      "Our kids didn't leave the freshwater pool and rain dance all afternoon. Very clean cottages, lush chikoo trees, and just 2 minutes from Nandgaon beach.",
  },
  {
    name: "Meera Joshi",
    origin: "Pune, Maharashtra",
    stayType: "One-Day Agro Picnic",
    rating: "4.6",
    quote:
      "Authentic ghar-ka-khana and peaceful village vibes without commercial resort noise. The 5:30 PM kulhad masala chai under the trees was unforgettable.",
  },
  {
    name: "Vikram & Kavita Sawant",
    origin: "Dadar, Mumbai",
    stayType: "Couple Dusk Escape",
    rating: "4.9",
    quote:
      "Sitting around the evening bonfire with hot bhakri and pithla felt miles away from Mumbai traffic, yet it was only a two-hour drive.",
  },
  {
    name: "Prasad & Family",
    origin: "Vasai, Palghar",
    stayType: "Private Farm Buyout",
    rating: "4.7",
    quote:
      "Booked the whole 6-acre estate for my parents' anniversary. Shanti Kaki's chulha kitchen and the open lawns made it effortless for 28 guests.",
  },
];

export default function ReviewsSection() {
  const [activeIndex, setActiveIndex] = useState(0);
  const trackRef = useRef<HTMLDivElement>(null);

  const visiblePair = [
    GUEST_REVIEWS[activeIndex % GUEST_REVIEWS.length],
    GUEST_REVIEWS[(activeIndex + 1) % GUEST_REVIEWS.length],
  ];

  useEffect(() => {
    if (!trackRef.current) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.fromTo(
      trackRef.current,
      { opacity: 0.4, x: 14 },
      { opacity: 1, x: 0, duration: 0.35, ease: "power2.out" }
    );
  }, [activeIndex]);

  const prevReview = () =>
    setActiveIndex((i) => (i - 1 + GUEST_REVIEWS.length) % GUEST_REVIEWS.length);
  const nextReview = () =>
    setActiveIndex((i) => (i + 1) % GUEST_REVIEWS.length);

  return (
    <section
      id="reviews"
      className="gsap-reveal w-full max-w-6xl mx-auto px-6 lg:px-12 py-16 lg:py-24"
    >
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-earthy-teak/15 mb-8">
        <div>
          <p className="font-mono-label text-[11px] uppercase tracking-[0.12em] text-paddy-olive mb-2 flex items-center gap-1.5">
            <span className="material-symbols-outlined text-[15px]">
              verified
            </span>
            <span>Guest Impressions</span>
          </p>
          <h2 className="font-editorial text-[32px] sm:text-[40px] leading-[1.12] tracking-[-0.015em] text-roasted-tamarind font-normal">
            Words from Families Who Stayed
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <div className="inline-flex items-center gap-3 px-4 py-2.5 rounded-xl bg-sandstone-courtyard border border-earthy-teak/15">
            <span className="font-editorial text-[26px] leading-none text-roasted-tamarind">
              4.2 <span className="text-[14px] text-earthy-teak">/ 5</span>
            </span>
            <div className="h-6 w-px bg-earthy-teak/20" />
            <span className="font-mono-label text-[10px] uppercase tracking-wider text-earthy-teak">
              200+ Reviews
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={prevReview}
              aria-label="Previous review"
              className="w-9 h-9 rounded-lg border border-earthy-teak/25 bg-warm-khadi-ivory text-roasted-tamarind hover:bg-sandstone-courtyard flex items-center justify-center transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">
                arrow_back
              </span>
            </button>
            <button
              type="button"
              onClick={nextReview}
              aria-label="Next review"
              className="w-9 h-9 rounded-lg border border-earthy-teak/25 bg-warm-khadi-ivory text-roasted-tamarind hover:bg-sandstone-courtyard flex items-center justify-center transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">
                arrow_forward
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* 2-Card Carousel Track */}
      <div
        ref={trackRef}
        className="grid grid-cols-1 md:grid-cols-2 gap-6"
      >
        {visiblePair.map((review, idx) => (
          <article
            key={`${review.name}-${idx}`}
            className={`bg-sandstone-courtyard/65 border border-earthy-teak/15 rounded-xl p-6 sm:p-7 flex flex-col justify-between gap-6 ${
              idx === 1 ? "hidden md:flex" : "flex"
            }`}
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-mono-label text-[10px] uppercase tracking-wider text-paddy-olive font-semibold">
                  {review.stayType}
                </span>
                <span className="inline-flex items-center gap-1 font-mono-label text-[11px] font-semibold text-roasted-tamarind">
                  <span
                    className="material-symbols-outlined text-[14px] text-marigold-dusk"
                    style={{ fontVariationSettings: "'FILL' 1" }}
                  >
                    star
                  </span>
                  {review.rating}
                </span>
              </div>
              <p className="font-editorial text-[21px] sm:text-[23px] leading-[1.45] text-roasted-tamarind">
                &ldquo;{review.quote}&rdquo;
              </p>
            </div>

            <div className="pt-4 border-t border-earthy-teak/15 flex items-center justify-between text-[12px]">
              <div>
                <div className="font-semibold text-roasted-tamarind">
                  {review.name}
                </div>
                <div className="text-earthy-teak flex items-center gap-1 mt-0.5">
                  <span className="material-symbols-outlined text-[13px]">
                    location_on
                  </span>
                  <span>{review.origin}</span>
                </div>
              </div>
              <span className="material-symbols-outlined text-[18px] text-paddy-olive">
                verified_user
              </span>
            </div>
          </article>
        ))}
      </div>

      {/* Carousel Dots */}
      <div className="flex items-center justify-center gap-2 mt-6">
        {GUEST_REVIEWS.map((r, idx) => (
          <button
            key={r.name}
            type="button"
            aria-label={`Go to review ${idx + 1}`}
            onClick={() => setActiveIndex(idx)}
            className={`h-2 rounded-full transition-all cursor-pointer ${
              idx === activeIndex
                ? "w-6 bg-sunset-terracotta"
                : "w-2 bg-earthy-teak/25 hover:bg-earthy-teak/45"
            }`}
          />
        ))}
      </div>
    </section>
  );
}
