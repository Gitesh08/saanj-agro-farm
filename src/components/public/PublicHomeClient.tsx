"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { readDb } from "@/lib/store";
import { fetchPublicPackages } from "@/lib/publicData";
import { openCookiePreferences } from "@/lib/consent";
import type { GallerySlot, PackageRate } from "@/lib/types";
import AmenitiesSection from "./AmenitiesSection";
import CookieNotice from "./CookieNotice";
import EventsSection from "./EventsSection";
import FaqSection from "./FaqSection";
import GallerySection from "./GallerySection";
import InstagramReelsSection from "./InstagramReelsSection";
import ReviewsSection from "./ReviewsSection";
import SaanjSunDial from "./SaanjSunDial";
import SaanjWordMark from "./SaanjWordMark";
import TariffCards from "./TariffCards";
import { fetchGallery, isHomepageSpot, useResolvedMedia } from "@/lib/media";
import { optimizedUrl } from "@/lib/mediaUrl";

gsap.registerPlugin(ScrollTrigger, SplitText);

interface PublicHomeClientProps {
  packages: PackageRate[];
  gallerySlots: GallerySlot[];
}

const SAANJ_LAT = "19.7523666";
const SAANJ_LNG = "72.6871944";
const SAANJ_DIRECTIONS_URL = `https://www.google.com/maps/dir/?api=1&destination=${SAANJ_LAT},${SAANJ_LNG}`;

function SahyadriDivider() {
  return (
    <div className="sahyadri-divider w-full max-w-5xl mx-auto px-6 py-2 flex items-center justify-center gap-4">
      <div className="sahyadri-rule flex-1 h-px bg-earthy-teak/15 origin-right" />
      <svg
        aria-hidden="true"
        className="w-24 h-10 shrink-0"
        fill="none"
        viewBox="0 0 120 48"
        xmlns="http://www.w3.org/2000/svg"
      >
        <circle
          className="sahyadri-sun"
          cx="60"
          cy="26"
          fill="#D99B38"
          fillOpacity="0.2"
          r="13"
        />
        <path
          className="sahyadri-path"
          d="M48 28 A12 12 0 0 1 72 28"
          stroke="#C85A32"
          strokeLinecap="round"
          strokeWidth="1.5"
        />
        <path
          className="sahyadri-path"
          d="M12 36 Q38 18 62 32 T108 36"
          stroke="#556B45"
          strokeLinecap="round"
          strokeWidth="1.5"
        />
      </svg>
      <div className="sahyadri-rule flex-1 h-px bg-earthy-teak/15 origin-left" />
    </div>
  );
}

export default function PublicHomeClient({
  packages: initialPackages,
  gallerySlots: initialGallerySlots,
}: PublicHomeClientProps) {
  const [packages, setPackages] = useState<PackageRate[]>(initialPackages);
  const [storedSlots, setGallerySlots] =
    useState<GallerySlot[]>(initialGallerySlots);
  // Homepage sections only use the fixed spots; the rest of the library lives on /gallery.
  // URLs are swapped for resized AVIF/WebP versions (1920 px is sharp on laptops and far
  // lighter than the 3840 px originals).
  const gallerySlots = useResolvedMedia(storedSlots.filter(isHomepageSpot)).map((s) => ({
    ...s,
    url: optimizedUrl(s.url, 1920),
  }));
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolledPastHero, setScrolledPastHero] = useState(false);
  const [mapView, setMapView] = useState<"map" | "satellite">("map");
  const rootRef = useRef<HTMLDivElement>(null);
  const heroRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const syncFromStore = () => {
      const db = readDb();
      setPackages(db.packages);
      setGallerySlots(db.gallerySlots);
    };
    syncFromStore();
    fetchGallery().then((data) => data && setGallerySlots(data.items));
    // Live site: the owner's saved prices from the database.
    fetchPublicPackages().then((p) => p && setPackages(p));
    window.addEventListener("storage", syncFromStore);
    return () => window.removeEventListener("storage", syncFromStore);
  }, []);

  useEffect(() => {
    const onScroll = () => {
      const heroHeight = heroRef.current?.offsetHeight ?? 600;
      setScrolledPastHero(window.scrollY >= heroHeight - 64);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  const slot = (id: string, fallback: string) =>
    gallerySlots.find((s) => s.id === id)?.url || fallback;

  const heroImage = slot("slot-01", "");
  const chaiImage = slot("slot-02", heroImage);
  const poolImage = slot("slot-03", heroImage);
  const cottageImage = slot("slot-04", heroImage);
  const chulhaImage = slot("slot-05", heroImage);
  const bonfireImage = slot("slot-06", heroImage);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const ctx = gsap.context(() => {
      // Top reading progress hairline
      gsap.to(".scroll-progress-bar", {
        scaleX: 1,
        ease: "none",
        scrollTrigger: {
          trigger: document.documentElement,
          start: "top top",
          end: "bottom bottom",
          scrub: 0.2,
        },
      });

      // Hero SplitText line-mask reveal + eyebrow & CTA stagger
      SplitText.create(".hero-split-title", {
        type: "lines",
        mask: "lines",
        autoSplit: true,
        onSplit: (self) =>
          gsap.from(self.lines, {
            yPercent: 110,
            opacity: 0,
            stagger: 0.1,
            duration: 0.9,
            ease: "expo.out",
            clearProps: "transform",
          }),
      });

      gsap.from(".gsap-hero-item", {
        y: 18,
        opacity: 0,
        duration: 0.7,
        stagger: 0.12,
        ease: "power3.out",
        clearProps: "transform",
      });

      // Scrubbed hero background depth parallax
      gsap.to(".gsap-hero-bg", {
        yPercent: 12,
        ease: "none",
        scrollTrigger: {
          trigger: ".gsap-hero-section",
          start: "top top",
          end: "bottom top",
          scrub: true,
        },
      });

      // Story section: main image unscale + floating inset courtyard parallax
      gsap.from(".story-main-img", {
        scale: 1.07,
        duration: 1.05,
        ease: "power3.out",
        clearProps: "transform",
        scrollTrigger: {
          trigger: "#story",
          start: "top 82%",
          once: true,
        },
      });

      gsap.fromTo(
        ".story-inset-frame",
        { y: 18 },
        {
          y: -18,
          ease: "none",
          scrollTrigger: {
            trigger: "#story",
            start: "top bottom",
            end: "bottom top",
            scrub: 0.6,
          },
        }
      );

      gsap.from(".story-stagger", {
        y: 18,
        opacity: 0,
        duration: 0.6,
        stagger: 0.08,
        ease: "power3.out",
        clearProps: "transform,opacity",
        scrollTrigger: {
          trigger: "#story",
          start: "top 95%",
          once: true,
        },
      });

      // Story ledger numbers CountUp (replays smoothly when entering from top or bottom)
      gsap.utils.toArray<HTMLElement>("[data-count-target]").forEach((el) => {
        const target = Number(el.dataset.countTarget || 0);
        const suffix = el.dataset.countSuffix || "";
        const formatComma = el.dataset.countComma === "true";
        const counter = { val: 0 };

        const runCount = () => {
          gsap.killTweensOf(counter);
          counter.val = 0;
          gsap.to(counter, {
            val: target,
            duration: 1.05,
            ease: "power2.out",
            onUpdate: () => {
              const rounded = Math.round(counter.val);
              el.textContent =
                (formatComma ? rounded.toLocaleString("en-IN") : String(rounded)) +
                suffix;
            },
          });
        };

        ScrollTrigger.create({
          trigger: ".story-ledger",
          start: "top 92%",
          end: "bottom 8%",
          onEnter: runCount,
          onEnterBack: runCount,
        });
      });

      // Sahyadri dividers SVG path draw-on
      gsap.utils.toArray<HTMLElement>(".sahyadri-divider").forEach((divider) => {
        const paths = divider.querySelectorAll<SVGGeometryElement>(".sahyadri-path");
        paths.forEach((p) => {
          const len = p.getTotalLength();
          gsap.set(p, { strokeDasharray: len, strokeDashoffset: len });
        });

        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: divider,
            start: "top 88%",
            once: true,
          },
        });

        tl.from(divider.querySelectorAll(".sahyadri-rule"), {
          scaleX: 0,
          duration: 0.65,
          ease: "power2.out",
        })
          .to(
            paths,
            {
              strokeDashoffset: 0,
              duration: 0.85,
              stagger: 0.1,
              ease: "power2.out",
            },
            "-=0.45"
          )
          .from(
            divider.querySelectorAll(".sahyadri-sun"),
            {
              scale: 0.5,
              opacity: 0,
              transformOrigin: "center",
              duration: 0.5,
              ease: "back.out(1.6)",
            },
            "-=0.5"
          );
      });

      // Experiences section: SplitText heading + staggered cards + subtle photo parallax
      SplitText.create(".exp-split-heading", {
        type: "lines",
        mask: "lines",
        autoSplit: true,
        onSplit: (self) =>
          gsap.from(self.lines, {
            yPercent: 105,
            opacity: 0,
            stagger: 0.08,
            duration: 0.8,
            ease: "expo.out",
            clearProps: "transform",
            scrollTrigger: {
              trigger: "#experiences",
              start: "top 84%",
              once: true,
            },
          }),
      });

      gsap.from(".gsap-exp-card", {
        y: 22,
        scale: 0.98,
        duration: 0.65,
        stagger: 0.1,
        ease: "power3.out",
        clearProps: "transform",
        scrollTrigger: {
          trigger: ".gsap-exp-grid",
          start: "top 95%",
          once: true,
        },
      });

      gsap.utils.toArray<HTMLElement>(".gsap-exp-img").forEach((img) => {
        gsap.fromTo(
          img,
          { yPercent: -5 },
          {
            yPercent: 5,
            ease: "none",
            scrollTrigger: {
              trigger: img.closest(".gsap-exp-card"),
              start: "top bottom",
              end: "bottom top",
              scrub: true,
            },
          }
        );
      });

      // Location opposing entrance (avoid scale on iframe parent so Google Maps measures 100% bounds)
      const mm = gsap.matchMedia();
      mm.add("(min-width: 1024px)", () => {
        gsap.from(".location-left", {
          x: -18,
          duration: 0.7,
          ease: "power3.out",
          clearProps: "transform",
          scrollTrigger: {
            trigger: "#location",
            start: "top 95%",
            once: true,
          },
        });
        gsap.from(".location-right", {
          x: 18,
          duration: 0.7,
          ease: "power3.out",
          clearProps: "transform",
          scrollTrigger: {
            trigger: "#location",
            start: "top 95%",
            once: true,
          },
        });
      });

      mm.add("(max-width: 1023px)", () => {
        gsap.from(".location-card", {
          y: 20,
          duration: 0.6,
          ease: "power2.out",
          clearProps: "transform",
          scrollTrigger: {
            trigger: "#location",
            start: "top 95%",
            once: true,
          },
        });
      });

      // Footer column cascade
      gsap.from(".footer-stagger", {
        y: 16,
        opacity: 0,
        duration: 0.55,
        stagger: 0.09,
        ease: "power2.out",
        clearProps: "transform,opacity",
        scrollTrigger: {
          trigger: "footer",
          start: "top 95%",
          once: true,
        },
      });

      // Fallback for any remaining gsap-reveal blocks
      gsap.utils.toArray<HTMLElement>(".gsap-reveal").forEach((el) => {
        gsap.from(el, {
          y: 20,
          opacity: 0,
          duration: 0.6,
          ease: "power2.out",
          clearProps: "transform,opacity",
          scrollTrigger: {
            trigger: el,
            start: "top 95%",
            once: true,
          },
        });
      });
    }, rootRef);

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => ScrollTrigger.refresh());
    }

    return () => ctx.revert();
  }, []);

  const scrollToTariffs = () => {
    setMobileMenuOpen(false);
    const el = document.getElementById("tariffs");
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div
      ref={rootRef}
      className="min-h-screen bg-warm-khadi-ivory text-roasted-tamarind flex flex-col"
    >
      {/* Top Scroll Progress Hairline */}
      <div
        aria-hidden="true"
        className="scroll-progress-bar fixed top-0 left-0 right-0 h-[2.5px] z-[60] bg-gradient-to-r from-sunset-terracotta via-marigold-dusk to-paddy-olive origin-left scale-x-0 pointer-events-none"
      />
      {/* Header: transparent over hero, warm khadi ivory once scrolled past hero */}
      <header
        className={`fixed top-0 w-full z-50 transition-all duration-300 ${scrolledPastHero || mobileMenuOpen
          ? "bg-warm-khadi-ivory/95 backdrop-blur-md border-b border-roasted-tamarind/10 shadow-xs"
          : "bg-transparent border-b border-transparent"
          }`}
      >
        <div className="h-16 max-w-6xl mx-auto px-6 lg:px-12 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-0">
            <img
              src="/saanj-agro-tourism-logo.webp"
              alt="Saanj Agro Tourism Logo"
              width={512}
              height={512}
              decoding="async"
              className="w-12 h-12 sm:w-14 sm:h-14 object-contain shrink-0"
            />
            <SaanjWordMark
              className={`-ml-0.5 w-16 h-8 transition-colors duration-300 ${scrolledPastHero || mobileMenuOpen
                ? "bg-roasted-tamarind"
                : "bg-white"
                }`}
            />
          </Link>

          <div className="flex items-center gap-6">
            <nav
              className={`hidden md:flex items-center gap-5 text-[13px] font-medium transition-colors duration-300 ${scrolledPastHero ? "text-earthy-teak" : "text-white/90"
                }`}
            >
              <a
                href="#experiences"
                className={
                  scrolledPastHero
                    ? "hover:text-roasted-tamarind transition-colors"
                    : "hover:text-white transition-colors"
                }
              >
                Experiences
              </a>
              <a
                href="#amenities"
                className={
                  scrolledPastHero
                    ? "hover:text-roasted-tamarind transition-colors"
                    : "hover:text-white transition-colors"
                }
              >
                Amenities
              </a>
              <a
                href="#gallery"
                className={
                  scrolledPastHero
                    ? "hover:text-roasted-tamarind transition-colors"
                    : "hover:text-white transition-colors"
                }
              >
                Gallery
              </a>
              <a
                href="#tariffs"
                className={
                  scrolledPastHero
                    ? "hover:text-roasted-tamarind transition-colors"
                    : "hover:text-white transition-colors"
                }
              >
                Tariffs
              </a>
              <a
                href="#reviews"
                className={
                  scrolledPastHero
                    ? "hover:text-roasted-tamarind transition-colors"
                    : "hover:text-white transition-colors"
                }
              >
                Reviews
              </a>
              <a
                href="#faq"
                className={
                  scrolledPastHero
                    ? "hover:text-roasted-tamarind transition-colors"
                    : "hover:text-white transition-colors"
                }
              >
                FAQ
              </a>
            </nav>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={scrollToTariffs}
                className="hidden sm:inline-flex px-4 py-2 text-[12px] font-semibold uppercase tracking-[0.06em] bg-sunset-terracotta text-white rounded-lg hover:bg-primary transition-colors cursor-pointer"
              >
                View Tariffs
              </button>
              <button
                type="button"
                aria-label="Toggle navigation menu"
                aria-expanded={mobileMenuOpen}
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                className={`md:hidden w-9 h-9 rounded-lg border flex items-center justify-center transition-colors cursor-pointer ${scrolledPastHero || mobileMenuOpen
                  ? "border-roasted-tamarind/15 text-roasted-tamarind hover:bg-sandstone-courtyard/60"
                  : "border-white/30 text-white hover:bg-white/10"
                  }`}
              >
                <span className="material-symbols-outlined text-[20px]">
                  {mobileMenuOpen ? "close" : "menu"}
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Hamburger Dropdown Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-warm-khadi-ivory border-t border-roasted-tamarind/10 px-6 py-4 flex flex-col gap-2 shadow-md">
            {[
              ["#experiences", "Experiences", "explore"],
              ["#amenities", "Amenities", "eco"],
              ["#gallery", "Gallery", "photo_library"],
              ["#sundial", "Day Rhythm", "wb_twilight"],
              ["#tariffs", "Stays & Tariffs", "payments"],
              ["#reviews", "Guest Reviews", "verified"],
              ["#faq", "FAQ", "help_outline"],
              ["#location", "Palghar Location", "location_on"],
            ].map(([href, label, icon]) => (
              <a
                key={href}
                href={href}
                onClick={() => setMobileMenuOpen(false)}
                className="py-2 text-[14px] font-medium text-roasted-tamarind border-b border-earthy-teak/10 flex items-center gap-2.5"
              >
                <span className="material-symbols-outlined text-[18px] text-sunset-terracotta">
                  {icon}
                </span>
                <span>{label}</span>
              </a>
            ))}
            <button
              type="button"
              onClick={scrollToTariffs}
              className="mt-2 w-full py-2.5 rounded-lg bg-sunset-terracotta text-white text-[13px] font-semibold uppercase tracking-[0.06em] cursor-pointer"
            >
              View Tariffs
            </button>
          </div>
        )}
      </header>

      <main className="w-full">
        {/* 1. Architectural Golden-Hour Hero */}
        <section
          ref={heroRef}
          className="gsap-hero-section relative w-full h-[88svh] min-h-[560px] md:h-[100svh] md:max-h-[920px] overflow-hidden flex items-end"
        >
          <img
            src={heroImage}
            alt="Saanj Agro Tourism Resort at Golden Hour"
            fetchPriority="high"
            decoding="sync"
            className="gsap-hero-bg absolute inset-0 w-full h-full object-cover object-[14%_75%] md:object-[center_75%]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-starlit-banyan-night/70 via-starlit-banyan-night/15 via-35% to-transparent" />

          <div className="relative z-10 w-full max-w-6xl mx-auto px-6 lg:px-12 pb-7 pt-24 md:pb-12 flex flex-col gap-4 md:gap-5">
            <div className="max-w-lg">
              <p className="gsap-hero-item font-mono-label text-[11px] uppercase tracking-[0.16em] text-warm-khadi-ivory/80 mb-2">
                Nandgaon · Palghar
              </p>
              <h1 className="hero-split-title font-editorial text-[32px] sm:text-[46px] lg:text-[56px] leading-[1.06] tracking-[-0.02em] text-warm-khadi-ivory font-normal">
                Coastal farmstead,
                <br className="sm:hidden" /> quiet dusk.
              </h1>
            </div>

            {/* Single Primary Hero CTA */}
            <div className="gsap-hero-item flex items-center">
              <button
                type="button"
                onClick={scrollToTariffs}
                className="inline-flex items-center gap-2.5 px-6 py-3 rounded-lg bg-warm-khadi-ivory text-roasted-tamarind text-[12px] font-semibold uppercase tracking-[0.08em] hover:bg-sandstone-courtyard transition-colors cursor-pointer shadow-sm"
              >
                <span>Book Your Stay</span>
                <span className="material-symbols-outlined text-[17px]">
                  arrow_forward
                </span>
              </button>
            </div>
          </div>
        </section>

        {/* 2. Editorial Story + Architectural 3-Column Ledger Strip */}
        <section
          id="story"
          className="w-full max-w-6xl mx-auto px-6 lg:px-12 py-16 lg:py-24"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-x-12 lg:gap-y-6 items-center">
            {/* Heading (First on mobile, top-right on desktop) */}
            <div className="story-stagger order-1 lg:col-span-6 lg:col-start-7">
              <div className="flex items-center gap-2 mb-2">
                <SaanjWordMark className="w-12 h-6 bg-paddy-olive" />
                <p className="font-mono-label text-[11px] uppercase tracking-[0.12em] text-paddy-olive">
                  · Palghar Agro Homestead
                </p>
              </div>
              <h2 className="font-editorial text-[32px] sm:text-[40px] leading-[1.12] tracking-[-0.015em] text-roasted-tamarind font-normal">
                An Unhurried Dusk in Palghar&apos;s Green Belt
              </h2>
            </div>

            {/* Photo Frame (Second on mobile, left column on desktop) */}
            <div className="order-2 lg:col-span-6 lg:col-start-1 lg:row-start-1 lg:row-span-2 relative pb-8 pr-6 sm:pr-8">
              <div className="w-full aspect-[4/3] rounded-xl overflow-hidden border border-earthy-teak/15 bg-sandstone-courtyard">
                <img
                  src={heroImage}
                  alt="Saanj Agro Tourism Resort cottages and lawn at dusk"
                  className="story-main-img w-full h-full object-cover"
                />
              </div>
              <div className="story-inset-frame absolute bottom-0 right-0 w-36 h-36 sm:w-44 sm:h-44 rounded-xl overflow-hidden shadow-lg bg-warm-khadi-ivory p-1.5 border border-earthy-teak/15">
                <img
                  src={chaiImage}
                  alt="Saanj Agro Tourism Resort courtyard detail"
                  decoding="sync"
                  className="w-full h-full object-cover rounded-lg"
                />
              </div>
            </div>

            {/* Narrative + Ledger (Third on mobile, bottom-right on desktop) */}
            <div className="story-stagger order-3 lg:col-span-6 lg:col-start-7 flex flex-col gap-6">
              <p className="text-[16px] leading-[1.7] text-earthy-teak">
                Tucked away in a lush coconut valley among paddy fields, Saanj
                is our family&apos;s quiet farmstead. Afternoons drift by in the
                freshwater pool and evenings gather around crackling chulha
                embers, puffed jowar bhakri, and hot farm-brewed chai.
              </p>

              {/* Architectural 3-Column Hairline Ledger Strip */}
              <div className="story-ledger grid grid-cols-3 border-y border-earthy-teak/15 divide-x divide-earthy-teak/15 py-4 sm:py-5">
                <div className="px-2 sm:px-3 flex flex-col items-center justify-center text-center gap-1.5 min-w-0">
                  <div className="inline-flex items-center justify-center gap-1.5 text-earthy-teak">
                    <span
                      style={{ fontSize: 15, lineHeight: 1 }}
                      className="material-symbols-outlined text-sunset-terracotta shrink-0"
                    >
                      history
                    </span>
                    <span className="font-mono-label text-[9.5px] sm:text-[10px] uppercase tracking-[0.06em] leading-none whitespace-nowrap">
                      Est. 2016
                    </span>
                  </div>
                  <div className="inline-flex items-baseline justify-center gap-1 whitespace-nowrap">
                    <span
                      data-count-target="10"
                      data-count-suffix="+"
                      className="font-editorial text-[22px] sm:text-[25px] leading-none text-roasted-tamarind tabular-nums"
                    >
                      10+
                    </span>
                    <span className="text-[12px] sm:text-[13px] text-earthy-teak font-medium">
                      Years
                    </span>
                  </div>
                </div>

                <div className="px-2 sm:px-3 flex flex-col items-center justify-center text-center gap-1.5 min-w-0">
                  <div className="inline-flex items-center justify-center gap-1.5 text-earthy-teak">
                    <span
                      style={{ fontSize: 15, lineHeight: 1 }}
                      className="material-symbols-outlined text-sunset-terracotta shrink-0"
                    >
                      groups
                    </span>
                    <span className="font-mono-label text-[9.5px] sm:text-[10px] uppercase tracking-[0.06em] leading-none whitespace-nowrap">
                      Families<span className="hidden sm:inline"> Hosted</span>
                    </span>
                  </div>
                  <div className="inline-flex items-baseline justify-center gap-1 whitespace-nowrap">
                    <span
                      data-count-target="12000"
                      data-count-suffix="+"
                      data-count-comma="true"
                      className="font-editorial text-[22px] sm:text-[25px] leading-none text-roasted-tamarind tabular-nums"
                    >
                      12,000+
                    </span>
                    <span className="hidden sm:inline text-[13px] text-earthy-teak font-medium">
                      Guests
                    </span>
                  </div>
                </div>

                <div className="px-2 sm:px-3 flex flex-col items-center justify-center text-center gap-1.5 min-w-0">
                  <div className="inline-flex items-center justify-center gap-1.5 text-earthy-teak">
                    <span
                      style={{ fontSize: 15, lineHeight: 1 }}
                      className="material-symbols-outlined text-sunset-terracotta shrink-0"
                    >
                      beach_access
                    </span>
                    <span className="font-mono-label text-[9.5px] sm:text-[10px] uppercase tracking-[0.06em] leading-none whitespace-nowrap">
                      Nandgaon<span className="hidden sm:inline"> Beach</span>
                    </span>
                  </div>
                  <div className="inline-flex items-baseline justify-center gap-1 whitespace-nowrap">
                    <span
                      data-count-target="2"
                      data-count-suffix=" min"
                      className="font-editorial text-[22px] sm:text-[25px] leading-none text-roasted-tamarind tabular-nums"
                    >
                      2 min
                    </span>
                    <span className="text-[12px] sm:text-[13px] text-earthy-teak font-medium">
                      Walk
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <SahyadriDivider />

        {/* 3. Asymmetric Magazine Experiences Grid */}
        <section
          id="experiences"
          className="w-full max-w-6xl mx-auto px-6 lg:px-12 py-16 lg:py-24 flex flex-col gap-10"
        >
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <p className="font-mono-label text-[11px] uppercase tracking-[0.12em] text-sunset-terracotta mb-2">
                Life at the Farm
              </p>
              <h2 className="exp-split-heading font-editorial text-[32px] sm:text-[40px] leading-[1.12] tracking-[-0.015em] text-roasted-tamarind font-normal">
                Curated Rural Experiences
              </h2>
            </div>
            <p className="text-[14px] text-earthy-teak max-w-sm">
              Open lawns, fresh well-fed pool water, wood-fired meals, and
              starlit evenings.
            </p>
          </div>

          {/* Asymmetric 12-Col Bento Grid */}
          <div className="gsap-exp-grid grid grid-cols-1 md:grid-cols-12 gap-6">
            {/* Wide 7-col Card 1 */}
            <article className="gsap-exp-card md:col-span-7 bg-sandstone-courtyard/70 border border-earthy-teak/15 rounded-xl overflow-hidden flex flex-col group">
              <div className="w-full h-64 sm:h-72 overflow-hidden">
                <img
                  src={poolImage}
                  alt="Pool, Rain Dance and Open Lawns"
                  className="gsap-exp-img w-full h-full object-cover scale-110 group-hover:scale-[1.13] transition-transform duration-500"
                />
              </div>
              <div className="p-6 flex flex-col gap-2">
                <span className="font-mono-label text-[10px] uppercase tracking-wider text-paddy-olive">
                  Fresh Pool · Music Rain Dance
                </span>
                <h3 className="font-editorial text-[26px] font-normal text-roasted-tamarind">
                  Pool, Rain Dance &amp; Open Lawns
                </h3>
                <p className="text-[14px] text-earthy-teak">
                  Splash under open skies or unwind poolside surrounded by
                  swaying coconut palms.
                </p>
              </div>
            </article>

            {/* Narrow 5-col Card 2 */}
            <article className="gsap-exp-card md:col-span-5 bg-sandstone-courtyard/70 border border-earthy-teak/15 rounded-xl overflow-hidden flex flex-col group">
              <div className="w-full h-64 sm:h-72 overflow-hidden">
                <img
                  src={cottageImage}
                  alt="Rustic AC Cottages and Family Rooms"
                  className="gsap-exp-img w-full h-full object-cover scale-110 group-hover:scale-[1.13] transition-transform duration-500"
                />
              </div>
              <div className="p-6 flex flex-col gap-2">
                <span className="font-mono-label text-[10px] uppercase tracking-wider text-paddy-olive">
                  AC &amp; Non-AC · Private Sit-outs
                </span>
                <h3 className="font-editorial text-[26px] font-normal text-roasted-tamarind">
                  Rustic Cottages &amp; Rooms
                </h3>
                <p className="text-[14px] text-earthy-teak">
                  Terracotta-roofed rooms with crisp linen and garden views.
                </p>
              </div>
            </article>

            {/* Narrow 5-col Card 3 */}
            <article className="gsap-exp-card md:col-span-5 bg-sandstone-courtyard/70 border border-earthy-teak/15 rounded-xl overflow-hidden flex flex-col group">
              <div className="w-full h-64 sm:h-72 overflow-hidden">
                <img
                  src={chulhaImage}
                  alt="Chulha and Farm-to-Table Kitchen"
                  className="gsap-exp-img w-full h-full object-cover scale-110 group-hover:scale-[1.13] transition-transform duration-500"
                />
              </div>
              <div className="p-6 flex flex-col gap-2">
                <span className="font-mono-label text-[10px] uppercase tracking-wider text-paddy-olive">
                  Hot Jowar Bhakri · Veg &amp; Non-Veg
                </span>
                <h3 className="font-editorial text-[26px] font-normal text-roasted-tamarind">
                  Chulha &amp; Farm Kitchen
                </h3>
                <p className="text-[14px] text-earthy-teak">
                  Slow-cooked Maharashtrian thalis and home-grown vegetables.
                </p>
              </div>
            </article>

            {/* Wide 7-col Card 4 */}
            <article className="gsap-exp-card md:col-span-7 bg-sandstone-courtyard/70 border border-earthy-teak/15 rounded-xl overflow-hidden flex flex-col group">
              <div className="w-full h-64 sm:h-72 overflow-hidden">
                <img
                  src={bonfireImage}
                  alt="Twilight Bonfire and Starlit Walks"
                  className="gsap-exp-img w-full h-full object-cover scale-110 group-hover:scale-[1.13] transition-transform duration-500"
                />
              </div>
              <div className="p-6 flex flex-col gap-2">
                <span className="font-mono-label text-[10px] uppercase tracking-wider text-paddy-olive">
                  Evening Bonfire · Orchard Trails
                </span>
                <h3 className="font-editorial text-[26px] font-normal text-roasted-tamarind">
                  Twilight Bonfire &amp; Starlit Walks
                </h3>
                <p className="text-[14px] text-earthy-teak">
                  Warm string lanterns, acoustic evenings around the fire, and
                  quiet orchard trails.
                </p>
              </div>
            </article>
          </div>
        </section>

        <SahyadriDivider />

        {/* 4. Interactive Saanj Sun-Dial */}
        <SaanjSunDial gallerySlots={gallerySlots} />

        {/* 5. Farmstead Amenities */}
        <AmenitiesSection />

        {/* 6. Visual Journal Gallery */}
        <GallerySection gallerySlots={gallerySlots} />

        {/* 7. Clear Package Tariff Cards */}
        <TariffCards
          packages={packages}
          initialCheckIn="2026-12-05"
          initialAdults={4}
        />

        <SahyadriDivider />

        {/* 8. Special Events & Gatherings */}
        <EventsSection gallerySlots={gallerySlots} />

        {/* 9. Instagram Reels Carousel */}
        <InstagramReelsSection gallerySlots={gallerySlots} />

        {/* 10. Guest Reviews */}
        <ReviewsSection />

        {/* 9. Frequently Asked Questions */}
        <FaqSection />

        {/* 10. Palghar Location */}
        <section
          id="location"
          className="w-full max-w-6xl mx-auto px-5 sm:px-6 lg:px-12 pb-16 lg:pb-24"
        >
          <div className="location-card bg-sandstone-courtyard/80 border border-earthy-teak/15 rounded-2xl p-5 sm:p-8 lg:p-10 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-x-10 lg:gap-y-6 items-center">
            {/* Heading & Intro (1st on mobile, top-left on desktop) */}
            <div className="location-left order-1 lg:col-span-5 lg:col-start-1 lg:row-start-1 flex flex-col gap-3">
              <p className="font-mono-label text-[11px] uppercase tracking-[0.12em] text-paddy-olive flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[15px]">
                  location_on
                </span>
                <span>Getting Here</span>
              </p>
              <h2 className="font-editorial text-[30px] sm:text-[38px] leading-[1.12] text-roasted-tamarind font-normal">
                Palghar&apos;s Quiet Green Belt
              </h2>
              <p className="text-[14.5px] sm:text-[15px] leading-relaxed text-earthy-teak">
                An easy, scenic 2-hour drive from Mumbai along NH-48, or a
                12-minute cab from Palghar Railway Station.
              </p>
            </div>

            {/* Interactive Map Stage (2nd on mobile right under heading, spans right column on desktop) */}
            <div className="location-right order-2 lg:col-span-7 lg:col-start-6 lg:row-start-1 lg:row-span-2 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono-label text-[10.5px] uppercase tracking-wider text-earthy-teak truncate">
                  Nandgaon · Palghar
                </span>
                <div className="inline-flex rounded-lg border border-earthy-teak/20 bg-white p-0.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setMapView("map")}
                    className={`px-3 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                      mapView === "map"
                        ? "bg-starlit-banyan-night text-warm-khadi-ivory"
                        : "text-earthy-teak hover:text-roasted-tamarind"
                    }`}
                  >
                    Map
                  </button>
                  <button
                    type="button"
                    onClick={() => setMapView("satellite")}
                    className={`px-3 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                      mapView === "satellite"
                        ? "bg-starlit-banyan-night text-warm-khadi-ivory"
                        : "text-earthy-teak hover:text-roasted-tamarind"
                    }`}
                  >
                    Satellite
                  </button>
                </div>
              </div>

              <div className="relative w-full h-64 sm:h-80 lg:h-[340px] rounded-xl border border-earthy-teak/15 overflow-hidden bg-sandstone-courtyard shadow-2xs">
                <iframe
                  key={mapView}
                  title="Saanj Agro Tourism Resort Location"
                  src={`https://maps.google.com/maps?q=${SAANJ_LAT},${SAANJ_LNG}&hl=en&z=${
                    mapView === "satellite" ? "18" : "16"
                  }&t=${mapView === "satellite" ? "k" : "m"}&output=embed`}
                  width="100%"
                  height="100%"
                  className="absolute inset-0 block w-full h-full border-0"
                  referrerPolicy="no-referrer-when-downgrade"
                  allowFullScreen
                />
              </div>
            </div>

            {/* Distance Ledger & Directions CTA (3rd at bottom on mobile, bottom-left on desktop) */}
            <div className="location-left order-3 lg:col-span-5 lg:col-start-1 lg:row-start-2 lg:self-start flex flex-col gap-5">
              <div className="grid grid-cols-3 border-t border-earthy-teak/15 pt-4 gap-3 text-[12px]">
                <div className="flex items-start gap-1.5">
                  <span className="material-symbols-outlined text-[16px] text-sunset-terracotta mt-0.5 shrink-0">
                    train
                  </span>
                  <div>
                    <span className="font-mono-label text-[10px] text-earthy-teak block uppercase">
                      Station
                    </span>
                    <span className="font-semibold text-roasted-tamarind">
                      12 min
                    </span>
                  </div>
                </div>
                <div className="flex items-start gap-1.5">
                  <span className="material-symbols-outlined text-[16px] text-sunset-terracotta mt-0.5 shrink-0">
                    beach_access
                  </span>
                  <div>
                    <span className="font-mono-label text-[10px] text-earthy-teak block uppercase">
                      Nandgaon
                    </span>
                    <span className="font-semibold text-roasted-tamarind">
                      2 min
                    </span>
                  </div>
                </div>
                <div className="flex items-start gap-1.5">
                  <span className="material-symbols-outlined text-[16px] text-sunset-terracotta mt-0.5 shrink-0">
                    directions_car
                  </span>
                  <div>
                    <span className="font-mono-label text-[10px] text-earthy-teak block uppercase">
                      Mumbai
                    </span>
                    <span className="font-semibold text-roasted-tamarind">
                      2 hrs
                    </span>
                  </div>
                </div>
              </div>

              <div>
                <a
                  href={SAANJ_DIRECTIONS_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-starlit-banyan-night text-warm-khadi-ivory hover:bg-roasted-tamarind text-[12px] font-semibold uppercase tracking-[0.06em] transition-colors shadow-xs"
                >
                  <span className="material-symbols-outlined text-[17px] text-marigold-dusk">
                    directions
                  </span>
                  <span>Get Directions</span>
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Professional Hospitality Footer */}
      <footer className="w-full bg-starlit-banyan-night text-warm-khadi-ivory pt-14 pb-10">
        <div className="max-w-6xl mx-auto px-6 lg:px-12">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-warm-khadi-ivory/15">
            {/* Brand & Address */}
            <div className="footer-stagger md:col-span-5 space-y-4">
              <Link href="/" className="inline-flex items-center gap-1">
                <img
                  src="/saanj-agro-tourism-logo.webp"
                  alt="Saanj Agro Tourism Logo"
                  width={512}
                  height={512}
                  decoding="async"
                  className="w-14 h-14 object-contain shrink-0"
                />
                <SaanjWordMark className="w-16 h-8 bg-warm-khadi-ivory" />
              </Link>
              <p className="text-[14px] text-warm-khadi-ivory/75 leading-relaxed max-w-sm">
                A family-run agro homestead in Nandgaon, Palghar, with quiet
                coconut groves, chulha meals, and coastal dusk.
              </p>
              <p className="font-mono-label text-[11px] text-warm-khadi-ivory/60 flex items-start gap-2">
                <span className="material-symbols-outlined text-[15px] text-marigold-dusk shrink-0 mt-0.5">
                  location_on
                </span>
                <span>
                  Laxmi Laxman Wadi, Nandgaon-Tarapur Road, Palghar, Maharashtra
                  401501
                </span>
              </p>
              <div className="flex flex-wrap items-center gap-2.5 pt-2">
                <a
                  href={`https://wa.me/919022090230?text=${encodeURIComponent(
                    "Hi Saanj Agro Tourism! I'd like to enquire about a stay / day picnic."
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Chat with Saanj Resort on WhatsApp"
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#25D366]/18 hover:bg-[#25D366]/28 border border-[#25D366]/30 text-warm-khadi-ivory text-[12px] font-medium transition-colors"
                >
                  <svg
                    viewBox="0 0 24 24"
                    width="16"
                    height="16"
                    fill="currentColor"
                    aria-hidden="true"
                    className="text-[#4ADE80]"
                  >
                    <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2 22l5.25-1.38c1.45.79 3.08 1.21 4.79 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2zm5.79 14.07c-.24.68-1.41 1.3-1.95 1.38-.52.08-1.18.11-1.91-.12-.44-.14-1-.33-1.72-.64-3.02-1.31-4.99-4.35-5.14-4.55-.15-.2-1.23-1.63-1.23-3.11 0-1.48.78-2.2 1.05-2.5.27-.3.6-.38.8-.38h.58c.18 0 .43-.07.67.51.25.6.85 2.08.92 2.23.07.15.12.33.02.53-.1.2-.15.33-.3.5-.15.18-.32.4-.45.53-.15.15-.3.31-.13.61.18.3.78 1.29 1.68 2.09 1.16 1.03 2.13 1.35 2.43 1.5.3.15.48.13.66-.08.18-.2.75-.88.95-1.18.2-.3.4-.25.68-.15.28.1 1.76.83 2.06.98.3.15.5.22.57.35.08.13.08.73-.16 1.41z" />
                  </svg>
                  <span>WhatsApp</span>
                </a>
                <a
                  href="https://www.instagram.com/saanj_resort?igsh=MWN4Mm82bnYwajB4cw=="
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Saanj Resort on Instagram"
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-warm-khadi-ivory/10 hover:bg-warm-khadi-ivory/20 text-warm-khadi-ivory text-[12px] font-medium transition-colors"
                >
                  <svg
                    viewBox="0 0 24 24"
                    width="16"
                    height="16"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
                    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                    <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
                  </svg>
                  <span>Instagram</span>
                </a>
                <a
                  href="https://youtube.com/@saanjresort?feature=shared"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Saanj Resort on YouTube"
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-warm-khadi-ivory/10 hover:bg-warm-khadi-ivory/20 text-warm-khadi-ivory text-[12px] font-medium transition-colors"
                >
                  <svg
                    viewBox="0 0 24 24"
                    width="17"
                    height="17"
                    fill="currentColor"
                    aria-hidden="true"
                  >
                    <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
                  </svg>
                  <span>YouTube</span>
                </a>
              </div>
            </div>

            {/* Explore Links */}
            <div className="footer-stagger md:col-span-3 space-y-3">
              <h3 className="font-mono-label text-[11px] uppercase tracking-[0.12em] text-marigold-dusk font-semibold">
                Explore
              </h3>
              <ul className="grid grid-cols-2 md:grid-cols-1 gap-2 text-[13px] text-warm-khadi-ivory/80">
                <li>
                  <a
                    href="#experiences"
                    className="hover:text-white transition-colors"
                  >
                    Experiences
                  </a>
                </li>
                <li>
                  <a
                    href="#amenities"
                    className="hover:text-white transition-colors"
                  >
                    Amenities
                  </a>
                </li>
                <li>
                  <a
                    href="#gallery"
                    className="hover:text-white transition-colors"
                  >
                    Gallery
                  </a>
                </li>
                <li>
                  <a
                    href="#tariffs"
                    className="hover:text-white transition-colors"
                  >
                    Stays &amp; Tariffs
                  </a>
                </li>
                <li>
                  <a
                    href="#events"
                    className="hover:text-white transition-colors"
                  >
                    Events &amp; Retreats
                  </a>
                </li>
                <li>
                  <a
                    href="#reviews"
                    className="hover:text-white transition-colors"
                  >
                    Guest Reviews
                  </a>
                </li>
                <li>
                  <a href="#faq" className="hover:text-white transition-colors">
                    FAQ
                  </a>
                </li>
              </ul>
            </div>

            {/* Visit & Direct Desk */}
            <div className="footer-stagger md:col-span-4 space-y-3">
              <h3 className="font-mono-label text-[11px] uppercase tracking-[0.12em] text-marigold-dusk font-semibold">
                Visit &amp; Host Desk
              </h3>
              <div className="space-y-2.5 text-[13px] text-warm-khadi-ivory/80">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[16px] text-sunset-terracotta">
                    schedule
                  </span>
                  <span>Check-in 1:00 PM · Check-out 11:00 AM</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[16px] text-sunset-terracotta">
                    wb_sunny
                  </span>
                  <span>Day Picnic: 9:00 AM – 6:00 PM</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[16px] text-sunset-terracotta">
                    train
                  </span>
                  <span>Palghar Station (12 min) · Nandgaon Beach (2 min)</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[16px] text-sunset-terracotta">
                    call
                  </span>
                  <a
                    href="tel:+919022090230"
                    className="hover:text-white transition-colors"
                  >
                    +91 90220 90230
                  </a>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Bar */}
          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-[12px] text-warm-khadi-ivory/60">
            <span>
              © 2026 Saanj Agro Tourism Resort, Palghar. All rights reserved.
            </span>
            <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
              <button
                type="button"
                onClick={openCookiePreferences}
                className="text-warm-khadi-ivory/65 hover:text-warm-khadi-ivory transition-colors cursor-pointer"
              >
                Privacy &amp; Cookies
              </button>
              <span aria-hidden className="text-warm-khadi-ivory/25">·</span>
              <span>
                Designed &amp; built by{" "}
                <a
                  href="https://gitesh.is-a.dev/"
                  target="_blank"
                  rel="noopener"
                  className="text-warm-khadi-ivory/80 underline decoration-warm-khadi-ivory/25 underline-offset-4 hover:text-warm-khadi-ivory hover:decoration-warm-khadi-ivory/70 transition-colors"
                >
                  Gitesh
                </a>
              </span>
            </div>
          </div>
        </div>
      </footer>

      <CookieNotice />
    </div>
  );
}
