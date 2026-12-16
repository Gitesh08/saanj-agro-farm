"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import reelsData from "@/data/reels.json";
import type { GallerySlot } from "@/lib/types";

gsap.registerPlugin(ScrollTrigger);

interface InstagramReelsSectionProps {
  gallerySlots?: GallerySlot[];
}

const INSTAGRAM_URL =
  "https://www.instagram.com/saanj_resort?igsh=MWN4Mm82bnYwajB4cw==";

function InstagramIcon({ size = 16 }: { size?: number }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
    </svg>
  );
}

export default function InstagramReelsSection(
  _props: InstagramReelsSectionProps
) {
  const sectionRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const [activeIdx, setActiveIdx] = useState<number | null>(null);

  useEffect(() => {
    if (!sectionRef.current) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const ctx = gsap.context(() => {
      gsap.from(".reel-header-strip", {
        y: 14,
        duration: 0.55,
        ease: "power2.out",
        clearProps: "transform",
        scrollTrigger: {
          trigger: sectionRef.current,
          start: "top 95%",
          once: true,
        },
      });

      gsap.from(".reel-card-item", {
        y: 18,
        scale: 0.98,
        duration: 0.6,
        stagger: 0.07,
        ease: "power3.out",
        clearProps: "transform",
        scrollTrigger: {
          trigger: trackRef.current,
          start: "top 95%",
          once: true,
        },
      });
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  const scrollTrack = (dir: -1 | 1) => {
    if (!trackRef.current) return;
    trackRef.current.scrollBy({ left: dir * 305, behavior: "smooth" });
  };

  useEffect(() => {
    if (activeIdx === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActiveIdx(null);
      if (e.key === "ArrowRight")
        setActiveIdx((i) => (i === null ? null : (i + 1) % reelsData.length));
      if (e.key === "ArrowLeft")
        setActiveIdx((i) =>
          i === null ? null : (i - 1 + reelsData.length) % reelsData.length
        );
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeIdx]);

  const activeReel = activeIdx !== null ? reelsData[activeIdx] : null;
  const headerAvatarUrl =
    reelsData.find(
      (r) =>
        r.handle === "saanj_resort" &&
        r.avatarUrl &&
        r.avatarUrl !== "/saanj-agro-tourism-logo.webp"
    )?.avatarUrl || "/saanj-agro-tourism-logo.webp";

  return (
    <section
      ref={sectionRef}
      id="reels"
      className="w-full max-w-6xl mx-auto px-6 lg:px-12 py-16 lg:py-24"
    >
      {/* Profile Header Strip */}
      <div className="reel-header-strip flex items-center justify-between gap-3 pb-6 mb-6 border-b border-earthy-teak/15">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-full p-[2px] bg-gradient-to-tr from-[#F58529] via-[#DD2A7B] to-[#8134AF] shrink-0">
            <div className="w-full h-full rounded-full bg-warm-khadi-ivory p-[2px] overflow-hidden">
              <img
                src={headerAvatarUrl}
                alt="Saanj Agro-Tourism Resort"
                onError={(e) => {
                  e.currentTarget.src = "/saanj-agro-tourism-logo.webp";
                }}
                className="w-full h-full object-cover rounded-full"
              />
            </div>
          </div>
          <div className="min-w-0">
            <h2 className="font-editorial text-[19px] sm:text-[26px] leading-tight text-roasted-tamarind font-normal truncate">
              Saanj Agro-Tourism Resort
            </h2>
            <p className="text-[12px] text-earthy-teak truncate">
              @saanj_resort · Reels
            </p>
          </div>
        </div>

        <a
          href={INSTAGRAM_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 sm:gap-2 px-3.5 py-2 sm:px-5 sm:py-2.5 rounded-lg bg-gradient-to-r from-[#E1306C] to-[#C13584] hover:opacity-95 text-white text-[12px] font-semibold tracking-[0.03em] transition-opacity shadow-xs shrink-0"
        >
          <InstagramIcon size={15} />
          <span>Follow</span>
        </a>
      </div>

      {/* Horizontal Carousel (No Scrollbar) with Floating Side Arrows */}
      <div className="relative">
        <button
          type="button"
          onClick={() => scrollTrack(-1)}
          aria-label="Scroll reels left"
          className="hidden sm:flex absolute -left-4 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-white border border-earthy-teak/20 shadow-md text-roasted-tamarind hover:bg-sandstone-courtyard items-center justify-center transition-colors cursor-pointer"
        >
          <span className="material-symbols-outlined text-[19px]">
            chevron_left
          </span>
        </button>

        <button
          type="button"
          onClick={() => scrollTrack(1)}
          aria-label="Scroll reels right"
          className="hidden sm:flex absolute -right-4 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-white border border-earthy-teak/20 shadow-md text-roasted-tamarind hover:bg-sandstone-courtyard items-center justify-center transition-colors cursor-pointer"
        >
          <span className="material-symbols-outlined text-[19px]">
            chevron_right
          </span>
        </button>

        <div
          ref={trackRef}
          className="no-scrollbar flex gap-4 overflow-x-auto snap-x snap-mandatory scroll-px-6 -mx-6 px-6 sm:mx-0 sm:px-0 sm:scroll-px-0"
        >
          {reelsData.map((reel, idx) => (
            <button
              key={reel.id}
              type="button"
              onClick={() => setActiveIdx(idx)}
              className="reel-card-item group text-left shrink-0 w-[272px] sm:w-[285px] snap-center sm:snap-start rounded-xl bg-white border border-earthy-teak/15 shadow-2xs hover:shadow-md transition-shadow overflow-hidden flex flex-col cursor-pointer"
            >
              {/* Card Top Bar */}
              <div className="px-3 py-2.5 flex items-center justify-between gap-2 w-full">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-7 h-7 rounded-full p-[1.5px] bg-gradient-to-tr from-[#F58529] via-[#DD2A7B] to-[#8134AF] shrink-0">
                    <div className="w-full h-full rounded-full bg-white p-[1px] overflow-hidden">
                      <img
                        src={reel.avatarUrl || "/saanj-agro-tourism-logo.webp"}
                        alt={reel.handle}
                        onError={(e) => {
                          e.currentTarget.src = "/saanj-agro-tourism-logo.webp";
                        }}
                        className="w-full h-full object-cover rounded-full"
                      />
                    </div>
                  </div>
                  <span className="text-[12px] font-semibold text-roasted-tamarind truncate">
                    {reel.handle}
                  </span>
                </div>
                <span className="text-earthy-teak/75">
                  <InstagramIcon size={15} />
                </span>
              </div>

              {/* Cover Media with Clean Play Button */}
              <div className="relative aspect-[4/4.2] w-full bg-sandstone-courtyard overflow-hidden">
                {reel.coverUrl && (
                  <img
                    src={reel.coverUrl}
                    alt={reel.caption}
                    loading="lazy"
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                )}
                <div className="absolute inset-0 flex items-center justify-center bg-black/10 group-hover:bg-black/20 transition-colors">
                  <span className="w-11 h-11 rounded-full bg-white/95 text-roasted-tamarind shadow-md flex items-center justify-center transition-transform duration-200 group-hover:scale-110">
                    <span
                      className="material-symbols-outlined text-[24px] ml-0.5"
                      style={{ fontVariationSettings: "'FILL' 1" }}
                    >
                      play_arrow
                    </span>
                  </span>
                </div>
              </div>

              {/* Card Footer: IG Icons + Caption */}
              <div className="p-3 space-y-2 w-full">
                <div className="flex items-center justify-between text-roasted-tamarind/80">
                  <div className="flex items-center gap-3">
                    <span className="material-symbols-outlined text-[19px]">
                      favorite_border
                    </span>
                    <span className="material-symbols-outlined text-[19px]">
                      chat_bubble_outline
                    </span>
                    <span className="material-symbols-outlined text-[19px]">
                      send
                    </span>
                  </div>
                  <span className="material-symbols-outlined text-[19px]">
                    bookmark_border
                  </span>
                </div>

                <p className="text-[12px] text-earthy-teak leading-snug line-clamp-2">
                  <strong className="text-roasted-tamarind font-semibold mr-1">
                    {reel.handle}
                  </strong>
                  {reel.caption}
                </p>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* In-Page Reel Embed Modal */}
      {activeReel && activeIdx !== null && (
        <div
          className="fixed inset-0 z-50 bg-starlit-banyan-night/85 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setActiveIdx(null)}
        >
          <div
            className="relative w-full max-w-[390px] bg-white rounded-2xl overflow-hidden shadow-2xl border border-earthy-teak/20 flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 bg-sandstone-courtyard/70 border-b border-earthy-teak/15 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <InstagramIcon size={15} />
                <span className="text-[13px] font-semibold text-roasted-tamarind truncate">
                  @{activeReel.handle}
                </span>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  aria-label="Previous reel"
                  onClick={() =>
                    setActiveIdx(
                      (activeIdx - 1 + reelsData.length) % reelsData.length
                    )
                  }
                  className="w-8 h-8 rounded-full hover:bg-earthy-teak/10 flex items-center justify-center text-roasted-tamarind cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[18px]">
                    chevron_left
                  </span>
                </button>
                <button
                  type="button"
                  aria-label="Next reel"
                  onClick={() =>
                    setActiveIdx((activeIdx + 1) % reelsData.length)
                  }
                  className="w-8 h-8 rounded-full hover:bg-earthy-teak/10 flex items-center justify-center text-roasted-tamarind cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[18px]">
                    chevron_right
                  </span>
                </button>
                <button
                  type="button"
                  aria-label="Close reel"
                  onClick={() => setActiveIdx(null)}
                  className="w-8 h-8 rounded-full hover:bg-earthy-teak/10 flex items-center justify-center text-roasted-tamarind cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[19px]">
                    close
                  </span>
                </button>
              </div>
            </div>

            <div className="w-full h-[540px] bg-white">
              <iframe
                key={activeReel.id}
                title={`Instagram Reel by ${activeReel.handle}`}
                src={`https://www.instagram.com/reel/${activeReel.id}/embed/`}
                className="w-full h-full border-0"
                allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"
                allowFullScreen
              />
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
