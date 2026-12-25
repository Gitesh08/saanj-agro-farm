"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import reviewsData from "@/data/reviews.json";
import reviewsSummary from "@/data/reviews-summary.json";
import Icon from "./Icon";
import { Announce, NewTab } from "./A11y";

gsap.registerPlugin(ScrollTrigger);

const GOOGLE_REVIEWS_URL =
  "https://www.google.com/maps/place/Saanj+Agro+Tourism+Resort/data=!4m2!3m1!1s0x3be6e21f6a054817:0x8c99e79827b8465e";

function GoogleGIcon({ size = 15 }: { size?: number }) {
  return (
    <svg
      viewBox="0 0 48 48"
      width={size}
      height={size}
      aria-hidden="true"
      className="shrink-0"
    >
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.7 17.74 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.11 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </svg>
  );
}

const GUEST_REVIEWS = reviewsData
  .filter((r) => Number(r.review?.rating || 0) >= 5)
  .map((r) => ({
    name: r.author?.name || "Verified Guest",
    profileUrl: r.author?.profile_url || "",
    origin: r.author?.badge || "Google Local Guide",
    published: r.time?.published || "Recently",
    stayType: r.review?.tag || "Verified Google Review",
    rating: Number(r.review?.rating || 5).toFixed(1),
    quote: r.review?.text || "",
  }));

function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("");
}

export default function ReviewsSection() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [expandedReviews, setExpandedReviews] = useState<Record<string, boolean>>({});
  const sectionRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const ratingRef = useRef<HTMLSpanElement>(null);
  const totalRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!sectionRef.current) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const ctx = gsap.context(() => {
      gsap.from(".review-card-item", {
        y: 18,
        opacity: 0,
        duration: 0.6,
        stagger: 0.1,
        ease: "power3.out",
        clearProps: "transform,opacity",
        scrollTrigger: {
          trigger: trackRef.current,
          start: "top 95%",
          once: true,
        },
      });

      const ratingObj = { val: 0 };
      const targetRating = Number(reviewsSummary.rating) || 4.2;
      const countObj = { val: 0 };
      const targetCount = Number(reviewsSummary.userRatingsTotal) || 200;

      const runReviewCounts = () => {
        if (ratingRef.current) {
          gsap.killTweensOf(ratingObj);
          ratingObj.val = 0;
          gsap.to(ratingObj, {
            val: targetRating,
            duration: 1.0,
            ease: "power2.out",
            onUpdate: () => {
              if (ratingRef.current) {
                ratingRef.current.textContent = ratingObj.val.toFixed(1);
              }
            },
          });
        }
        if (totalRef.current) {
          gsap.killTweensOf(countObj);
          countObj.val = 0;
          gsap.to(countObj, {
            val: targetCount,
            duration: 1.0,
            ease: "power2.out",
            onUpdate: () => {
              if (totalRef.current) {
                totalRef.current.textContent = `${Math.round(countObj.val)}`;
              }
            },
          });
        }
      };

      ScrollTrigger.create({
        trigger: sectionRef.current,
        start: "top 90%",
        end: "bottom 10%",
        onEnter: runReviewCounts,
        onEnterBack: runReviewCounts,
      });
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  const toggleExpand = (name: string) => {
    setExpandedReviews((prev) => ({ ...prev, [name]: !prev[name] }));
  };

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
      ref={sectionRef}
      id="reviews"
      className="w-full max-w-6xl mx-auto px-6 lg:px-12 py-16 lg:py-24"
    >
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-earthy-teak/15 mb-8">
        <div>
          <p className="font-mono-label text-[0.75rem] uppercase tracking-[0.12em] text-paddy-olive mb-2 flex items-center gap-1.5">
            <Icon name="verified" className="text-[0.9375rem]" />
            <span>Guest Impressions</span>
          </p>
          <h2 className="font-editorial text-[2rem] sm:text-[2.5rem] leading-[1.12] tracking-[-0.015em] text-roasted-tamarind font-normal">
            Words from Families Who Stayed
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <a
            href={GOOGLE_REVIEWS_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-3 px-4 py-2.5 rounded-xl bg-sandstone-courtyard border border-earthy-teak/15 hover:border-sunset-terracotta/40 transition-colors"
          >
            <GoogleGIcon size={22} />
            <span className="font-editorial text-[1.625rem] leading-none text-roasted-tamarind tabular-nums">
              <span ref={ratingRef}>
                {Number(reviewsSummary.rating).toFixed(1)}
              </span>{" "}
              <span className="text-[0.875rem] text-earthy-teak">/ 5</span>
            </span>
            <div className="h-6 w-px bg-earthy-teak/20" />
            <span className="font-mono-label text-[0.75rem] uppercase tracking-wider text-earthy-teak tabular-nums">
              <span ref={totalRef}>{reviewsSummary.userRatingsTotal}</span>+ Google Reviews<NewTab />
            </span>
          </a>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={prevReview}
              aria-label="Previous review"
              className="w-11 h-11 rounded-lg border border-earthy-teak/25 bg-warm-khadi-ivory text-roasted-tamarind hover:bg-sandstone-courtyard flex items-center justify-center transition-colors cursor-pointer"
            >
              <Icon name="arrow_back" className="text-[1.125rem]" />
            </button>
            <button
              type="button"
              onClick={nextReview}
              aria-label="Next review"
              className="w-11 h-11 rounded-lg border border-earthy-teak/25 bg-warm-khadi-ivory text-roasted-tamarind hover:bg-sandstone-courtyard flex items-center justify-center transition-colors cursor-pointer"
            >
              <Icon name="arrow_forward" className="text-[1.125rem]" />
            </button>
          </div>
        </div>
      </div>

      {/* 2-Card Carousel Track */}
      <div
        ref={trackRef}
        className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start"
      >
        {visiblePair.map((review, idx) => {
          const isLong = review.quote.length > 180;
          const isExpanded = Boolean(expandedReviews[review.name]);
          return (
            <article
              key={`${review.name}-${idx}`}
              className={`review-card-item bg-sandstone-courtyard/65 border border-earthy-teak/15 rounded-xl p-6 sm:p-7 flex flex-col justify-between gap-6 ${
                idx === 1 ? "hidden md:flex" : "flex"
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-mono-label text-[0.75rem] uppercase tracking-wider text-paddy-olive font-semibold">
                    <GoogleGIcon size={14} />
                    <span>Verified Google Review</span>
                  </span>
                  <span className="inline-flex items-center gap-1 font-mono-label text-[0.75rem] font-semibold text-roasted-tamarind shrink-0">
                    <Icon name="star" className="text-[0.875rem] text-marigold-dusk" style={{ fontVariationSettings: "'FILL' 1" }} />
                    <span className="sr-only">Rated </span>
                    {review.rating}
                    <span className="sr-only"> out of 5</span>
                  </span>
                </div>
                <p
                  className={`font-editorial text-[1.25rem] sm:text-[1.375rem] leading-[1.45] text-roasted-tamarind whitespace-pre-line ${
                    !isExpanded && isLong ? "line-clamp-4" : ""
                  }`}
                >
                  &ldquo;{review.quote}&rdquo;
                </p>
                {isLong && (
                  <button
                    type="button"
                    aria-expanded={isExpanded}
                    onClick={() => toggleExpand(review.name)}
                    className="py-1 font-mono-label text-[0.75rem] uppercase tracking-wider text-terracotta-ink hover:underline cursor-pointer"
                  >
                    {isExpanded ? "Show less" : "Read more"}
                    <span className="sr-only"> of the review by {review.name}</span>
                  </button>
                )}
              </div>

              <div className="pt-4 border-t border-earthy-teak/15 flex items-center justify-between gap-3 text-[0.75rem]">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="relative w-10 h-10 shrink-0">
                    <div aria-hidden="true" className="w-10 h-10 rounded-full bg-starlit-banyan-night text-warm-khadi-ivory flex items-center justify-center font-mono-label text-[0.75rem] font-semibold">
                      {getInitials(review.name)}
                    </div>
                    {review.profileUrl && (
                      <img
                        src={review.profileUrl}
                        alt=""
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        onError={(e) => {
                          e.currentTarget.style.display = "none";
                        }}
                        className="absolute inset-0 w-10 h-10 rounded-full object-cover border border-earthy-teak/20"
                      />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="font-semibold text-roasted-tamarind truncate">
                      {review.name}
                    </div>
                    <div className="text-earthy-teak text-[0.75rem] truncate mt-0.5">
                      {review.origin}
                    </div>
                  </div>
                </div>
                <span className="font-mono-label text-[0.75rem] text-earthy-teak shrink-0 hidden sm:inline">
                  {review.stayType}
                </span>
              </div>
            </article>
          );
        })}
      </div>

      <Announce>
        Review {activeIndex + 1} of {GUEST_REVIEWS.length}, by {visiblePair[0].name}
      </Announce>

      {/* Carousel Dots: small to look at, 24px to tap */}
      <div className="flex items-center justify-center mt-4">
        {GUEST_REVIEWS.map((r, idx) => (
          <button
            key={r.name}
            type="button"
            aria-label={`Go to review ${idx + 1}`}
            aria-current={idx === activeIndex}
            onClick={() => setActiveIndex(idx)}
            className="min-w-6 h-6 px-1 flex items-center justify-center rounded-full cursor-pointer"
          >
            <span
              className={`review-dot h-2 rounded-full transition-all ${
                idx === activeIndex ? "w-6 bg-terracotta-ink" : "w-2 bg-earthy-teak"
              }`}
            />
          </button>
        ))}
      </div>
    </section>
  );
}
