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
import { describePhoto } from "@/lib/photoAlt";
import Icon from "./Icon";
import { NewTab, SkipLink } from "./A11y";

gsap.registerPlugin(ScrollTrigger, SplitText);

interface PublicHomeClientProps {
  packages: PackageRate[];
  gallerySlots: GallerySlot[];
}

const SAANJ_LAT = "19.7523666";
const SAANJ_LNG = "72.6871944";
const SAANJ_DIRECTIONS_URL = `https://www.google.com/maps/dir/?api=1&destination=${SAANJ_LAT},${SAANJ_LNG}`;

function WhatsAppBrandIcon({ size = 16 }: { size?: number }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="currentColor"
      aria-hidden="true"
      className="shrink-0"
    >
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M12.031 2c-5.516 0-9.969 4.453-9.969 9.969 0 1.766.469 3.484 1.344 5L2 22l5.156-1.344a9.927 9.927 0 0 0 4.875 1.281h.004c5.512 0 9.965-4.453 9.965-9.969C22 6.453 17.547 2 12.031 2zm0 18.281h-.004a8.26 8.26 0 0 1-4.219-1.156l-.301-.18-3.133.82.836-3.055-.195-.312a8.265 8.265 0 0 1-1.266-4.43c0-4.578 3.727-8.305 8.313-8.305 2.219 0 4.305.863 5.871 2.434a8.248 8.248 0 0 1 2.434 5.871c0 4.582-3.73 8.313-8.336 8.313z"
      />
      <path d="M16.586 14.07c-.25-.125-1.477-.73-1.707-.812-.23-.082-.398-.125-.563.125-.168.25-.645.813-.789.98-.145.164-.289.188-.539.063-.25-.125-1.055-.391-2.008-1.242-.742-.66-1.242-1.477-1.387-1.727-.145-.25-.016-.387.109-.508.113-.113.25-.293.375-.438.125-.145.168-.25.25-.418.082-.164.043-.312-.02-.437-.062-.125-.562-1.352-.77-1.852-.203-.488-.406-.422-.562-.43-.145-.008-.313-.008-.477-.008s-.438.063-.668.313c-.23.25-.875.855-.875 2.086s.898 2.418 1.023 2.586c.125.164 1.766 2.695 4.277 3.781.598.258 1.063.41 1.426.527.602.192 1.148.164 1.578.102.48-.07 1.477-.605 1.688-1.188.207-.582.207-1.082.145-1.187-.063-.102-.23-.164-.48-.289z" />
    </svg>
  );
}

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
  const menuButtonRef = useRef<HTMLButtonElement>(null);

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

  return (
    <div
      ref={rootRef}
      className="site min-h-screen bg-warm-khadi-ivory text-roasted-tamarind flex flex-col"
    >
      <CookieNotice />
      <SkipLink />
      {/* Top Scroll Progress Hairline */}
      <div
        aria-hidden="true"
        className="scroll-progress-bar fixed top-0 left-0 right-0 h-[2.5px] z-[60] bg-gradient-to-r from-sunset-terracotta via-marigold-dusk to-paddy-olive origin-left scale-x-0 pointer-events-none"
      />
      {/* Header: transparent over hero, warm khadi ivory once scrolled past hero */}
      <header
        onKeyDown={(e) => {
          if (e.key !== "Escape" || !mobileMenuOpen) return;
          setMobileMenuOpen(false);
          menuButtonRef.current?.focus();
        }}
        className={`fixed top-0 w-full z-50 transition-all duration-300 ${scrolledPastHero || mobileMenuOpen
          ? "bg-warm-khadi-ivory/95 backdrop-blur-md border-b border-roasted-tamarind/10 shadow-xs"
          : "on-dark bg-transparent border-b border-transparent"
          }`}
      >
        <div className="h-16 max-w-6xl mx-auto px-4 sm:px-6 lg:px-12 flex items-center justify-between gap-2">
          <Link href="/" className="flex items-center gap-0">
            <img
              src="/saanj-agro-tourism-logo.webp"
              alt="Saanj Agro Tourism Resort home"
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
              aria-label="Main"
              className={`hidden md:flex items-center gap-5 text-[0.8125rem] font-medium transition-colors duration-300 ${scrolledPastHero ? "text-earthy-teak" : "text-white"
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

            <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
              <a
                href="#tariffs"
                className="hidden md:inline-flex px-4 py-2.5 text-[0.75rem] font-semibold uppercase tracking-[0.06em] bg-terracotta-ink text-white rounded-lg hover:bg-terracotta-deep transition-colors"
              >
                View Tariffs
              </a>
              <a
                href={`https://wa.me/919022090230?text=${encodeURIComponent(
                  "Hi Saanj Agro Tourism! I'd like to book a stay / day picnic."
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="md:hidden inline-flex items-center gap-1.5 h-11 px-3 rounded-lg bg-[#25D366] hover:bg-[#1EBE5B] active:scale-[0.98] text-roasted-tamarind text-[0.75rem] font-semibold tracking-tight whitespace-nowrap transition-all shrink-0"
              >
                <WhatsAppBrandIcon size={16} />
                <span>Book Now<span className="sr-only"> on WhatsApp</span><NewTab /></span>
              </a>
              <button
                ref={menuButtonRef}
                type="button"
                aria-label="Menu"
                aria-expanded={mobileMenuOpen}
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                className={`md:hidden w-11 h-11 rounded-lg border flex items-center justify-center transition-colors cursor-pointer shrink-0 ${scrolledPastHero || mobileMenuOpen
                  ? "border-roasted-tamarind/15 text-roasted-tamarind hover:bg-sandstone-courtyard/60"
                  : "border-white/60 text-white hover:bg-white/10"
                  }`}
              >
                <Icon name={mobileMenuOpen ? "close" : "menu"} className="text-[1.25rem]" />
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Hamburger Dropdown Menu */}
        {mobileMenuOpen && (
          <nav
            aria-label="Main"
            className="md:hidden bg-warm-khadi-ivory border-t border-roasted-tamarind/10 px-6 py-4 flex flex-col gap-2 shadow-md"
          >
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
                className="py-2.5 text-[0.875rem] font-medium text-roasted-tamarind border-b border-earthy-teak/10 flex items-center gap-2.5"
              >
                <Icon name={icon} className="text-[1.125rem] text-terracotta-ink" />
                <span>{label}</span>
              </a>
            ))}
            <a
              href="#tariffs"
              onClick={() => setMobileMenuOpen(false)}
              className="mt-2 w-full py-3 rounded-lg bg-terracotta-ink text-white text-center text-[0.8125rem] font-semibold uppercase tracking-[0.06em]"
            >
              View Tariffs
            </a>
          </nav>
        )}
      </header>

      <main id="main" tabIndex={-1} className="w-full">
        {/* 1. Architectural Golden-Hour Hero */}
        <section
          ref={heroRef}
          className="gsap-hero-section relative w-full h-[88svh] min-h-[560px] md:h-[100svh] md:max-h-[920px] overflow-hidden flex items-end"
        >
          <img
            src={heroImage}
            alt={describePhoto(heroImage, "Saanj Agro Tourism Resort")}
            fetchPriority="high"
            decoding="sync"
            className="gsap-hero-bg absolute inset-0 w-full h-full object-cover object-[14%_75%] md:object-[center_75%]"
          />
          {/* Darkens the photo behind the menu and the headline so both stay readable on any photo. */}
          <div className="absolute inset-0 bg-gradient-to-t from-starlit-banyan-night/70 via-starlit-banyan-night/50 via-40% to-transparent to-75%" />
          <div className="absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-starlit-banyan-night/50 to-transparent" />

          <div className="on-dark relative z-10 w-full max-w-6xl mx-auto px-6 lg:px-12 pb-10 pt-24 md:pb-20 flex flex-col gap-4 md:gap-5">
            <div className="max-w-lg">
              <p className="gsap-hero-item font-mono-label text-[0.75rem] uppercase tracking-[0.16em] text-warm-khadi-ivory mb-2">
                Nandgaon · Palghar
              </p>
              <h1 className="hero-split-title font-editorial text-[2rem] sm:text-[2.875rem] lg:text-[3.5rem] leading-[1.06] tracking-[-0.02em] text-warm-khadi-ivory font-normal">
                Coastal farmstead,
                <br className="sm:hidden" /> quiet dusk.
              </h1>
            </div>

            {/* Single Primary Hero CTA */}
            <div className="gsap-hero-item flex items-center">
              <a
                href="#tariffs"
                className="inline-flex items-center gap-2.5 px-6 py-3 rounded-lg bg-warm-khadi-ivory text-roasted-tamarind text-[0.75rem] font-semibold uppercase tracking-[0.08em] hover:bg-sandstone-courtyard transition-colors shadow-sm"
              >
                <span>Book Your Stay</span>
                <Icon name="arrow_forward" className="text-[1.0625rem]" />
              </a>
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
                <p className="font-mono-label text-[0.75rem] uppercase tracking-[0.12em] text-paddy-olive">
                  · Palghar Agro Homestead
                </p>
              </div>
              <h2 className="font-editorial text-[2rem] sm:text-[2.5rem] leading-[1.12] tracking-[-0.015em] text-roasted-tamarind font-normal">
                An Unhurried Dusk in Palghar&apos;s Green Belt
              </h2>
            </div>

            {/* Photo Frame (Second on mobile, left column on desktop) */}
            <div className="order-2 lg:col-span-6 lg:col-start-1 lg:row-start-1 lg:row-span-2 relative pb-8 pr-6 sm:pr-8">
              <div className="w-full aspect-[4/3] rounded-xl overflow-hidden border border-earthy-teak/15 bg-sandstone-courtyard">
                <img
                  src={heroImage}
                  alt={describePhoto(heroImage, "Saanj Agro Tourism Resort")}
                  className="story-main-img w-full h-full object-cover"
                />
              </div>
              <div className="story-inset-frame absolute bottom-0 right-0 w-36 h-36 sm:w-44 sm:h-44 rounded-xl overflow-hidden shadow-lg bg-warm-khadi-ivory p-1.5 border border-earthy-teak/15">
                <img
                  src={chaiImage}
                  alt={describePhoto(chaiImage, "The grounds at Saanj Agro Tourism Resort")}
                  decoding="sync"
                  className="w-full h-full object-cover rounded-lg"
                />
              </div>
            </div>

            {/* Narrative + Ledger (Third on mobile, bottom-right on desktop) */}
            <div className="story-stagger order-3 lg:col-span-6 lg:col-start-7 flex flex-col gap-6">
              <p className="text-[1rem] leading-[1.7] text-earthy-teak">
                Tucked away in a lush coconut valley among paddy fields, Saanj
                is our family&apos;s quiet farmstead. Afternoons drift by in the
                freshwater pool and evenings gather around crackling chulha
                embers, puffed jowar bhakri, and hot farm-brewed chai.
              </p>

              {/* Architectural 3-Column Hairline Ledger Strip */}
              <div className="story-ledger grid grid-cols-3 border-y border-earthy-teak/15 divide-x divide-earthy-teak/15 py-4 sm:py-5">
                <div className="px-2 sm:px-3 flex flex-col items-center justify-center text-center gap-1.5 min-w-0">
                  <div className="inline-flex items-center justify-center gap-1.5 text-earthy-teak">
                    <Icon name="history" style={{ fontSize: 15, lineHeight: 1 }} className="text-terracotta-ink shrink-0" />
                    <span className="font-mono-label text-[0.75rem] sm:text-[0.75rem] uppercase tracking-[0.06em] leading-none whitespace-nowrap">
                      Est. 2016
                    </span>
                  </div>
                  <div className="inline-flex items-baseline justify-center gap-1 whitespace-nowrap">
                    <span
                      data-count-target="10"
                      data-count-suffix="+"
                      className="font-editorial text-[1.375rem] sm:text-[1.5625rem] leading-none text-roasted-tamarind tabular-nums"
                    >
                      10+
                    </span>
                    <span className="text-[0.75rem] sm:text-[0.8125rem] text-earthy-teak font-medium">
                      Years
                    </span>
                  </div>
                </div>

                <div className="px-2 sm:px-3 flex flex-col items-center justify-center text-center gap-1.5 min-w-0">
                  <div className="inline-flex items-center justify-center gap-1.5 text-earthy-teak">
                    <Icon name="groups" style={{ fontSize: 15, lineHeight: 1 }} className="text-terracotta-ink shrink-0" />
                    <span className="font-mono-label text-[0.75rem] sm:text-[0.75rem] uppercase tracking-[0.06em] leading-none whitespace-nowrap">
                      Families<span className="hidden sm:inline"> Hosted</span>
                    </span>
                  </div>
                  <div className="inline-flex items-baseline justify-center gap-1 whitespace-nowrap">
                    <span
                      data-count-target="12000"
                      data-count-suffix="+"
                      data-count-comma="true"
                      className="font-editorial text-[1.375rem] sm:text-[1.5625rem] leading-none text-roasted-tamarind tabular-nums"
                    >
                      12,000+
                    </span>
                    <span className="hidden sm:inline text-[0.8125rem] text-earthy-teak font-medium">
                      Guests
                    </span>
                  </div>
                </div>

                <div className="px-2 sm:px-3 flex flex-col items-center justify-center text-center gap-1.5 min-w-0">
                  <div className="inline-flex items-center justify-center gap-1.5 text-earthy-teak">
                    <Icon name="beach_access" style={{ fontSize: 15, lineHeight: 1 }} className="text-terracotta-ink shrink-0" />
                    <span className="font-mono-label text-[0.75rem] sm:text-[0.75rem] uppercase tracking-[0.06em] leading-none whitespace-nowrap">
                      Nandgaon<span className="hidden sm:inline"> Beach</span>
                    </span>
                  </div>
                  <div className="inline-flex items-baseline justify-center gap-1 whitespace-nowrap">
                    <span
                      data-count-target="2"
                      data-count-suffix=" min"
                      className="font-editorial text-[1.375rem] sm:text-[1.5625rem] leading-none text-roasted-tamarind tabular-nums"
                    >
                      2 min
                    </span>
                    <span className="text-[0.75rem] sm:text-[0.8125rem] text-earthy-teak font-medium">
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
              <p className="font-mono-label text-[0.75rem] uppercase tracking-[0.12em] text-terracotta-ink mb-2">
                Life at the Farm
              </p>
              <h2 className="exp-split-heading font-editorial text-[2rem] sm:text-[2.5rem] leading-[1.12] tracking-[-0.015em] text-roasted-tamarind font-normal">
                Curated Rural Experiences
              </h2>
            </div>
            <p className="text-[0.875rem] text-earthy-teak max-w-sm">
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
                  alt={describePhoto(poolImage, "Pool and lawns at Saanj")}
                  className="gsap-exp-img w-full h-full object-cover scale-110 group-hover:scale-[1.13] transition-transform duration-500"
                />
              </div>
              <div className="p-6 flex flex-col gap-2">
                <span className="font-mono-label text-[0.75rem] uppercase tracking-wider text-paddy-olive">
                  Fresh Pool · Music Rain Dance
                </span>
                <h3 className="font-editorial text-[1.625rem] font-normal text-roasted-tamarind">
                  Pool, Rain Dance &amp; Open Lawns
                </h3>
                <p className="text-[0.875rem] text-earthy-teak">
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
                  alt={describePhoto(cottageImage, "A guest room at Saanj")}
                  className="gsap-exp-img w-full h-full object-cover scale-110 group-hover:scale-[1.13] transition-transform duration-500"
                />
              </div>
              <div className="p-6 flex flex-col gap-2">
                <span className="font-mono-label text-[0.75rem] uppercase tracking-wider text-paddy-olive">
                  AC Rooms
                </span>
                <h3 className="font-editorial text-[1.625rem] font-normal text-roasted-tamarind">
                  Rustic Cottages &amp; Rooms
                </h3>
                <p className="text-[0.875rem] text-earthy-teak">
                  Terracotta-roofed rooms with crisp linen and garden views.
                </p>
              </div>
            </article>

            {/* Narrow 5-col Card 3 */}
            <article className="gsap-exp-card md:col-span-5 bg-sandstone-courtyard/70 border border-earthy-teak/15 rounded-xl overflow-hidden flex flex-col group">
              <div className="w-full h-64 sm:h-72 overflow-hidden">
                <img
                  src={chulhaImage}
                  alt={describePhoto(chulhaImage, "Food being cooked at Saanj")}
                  className="gsap-exp-img w-full h-full object-cover scale-110 group-hover:scale-[1.13] transition-transform duration-500"
                />
              </div>
              <div className="p-6 flex flex-col gap-2">
                <span className="font-mono-label text-[0.75rem] uppercase tracking-wider text-paddy-olive">
                  Hot Jowar Bhakri · Veg &amp; Non-Veg
                </span>
                <h3 className="font-editorial text-[1.625rem] font-normal text-roasted-tamarind">
                  Chulha &amp; Farm Kitchen
                </h3>
                <p className="text-[0.875rem] text-earthy-teak">
                  Slow-cooked Maharashtrian thalis and home-grown vegetables.
                </p>
              </div>
            </article>

            {/* Wide 7-col Card 4 */}
            <article className="gsap-exp-card md:col-span-7 bg-sandstone-courtyard/70 border border-earthy-teak/15 rounded-xl overflow-hidden flex flex-col group">
              <div className="w-full h-64 sm:h-72 overflow-hidden">
                <img
                  src={bonfireImage}
                  alt={describePhoto(bonfireImage, "An evening at Saanj")}
                  className="gsap-exp-img w-full h-full object-cover scale-110 group-hover:scale-[1.13] transition-transform duration-500"
                />
              </div>
              <div className="p-6 flex flex-col gap-2">
                <span className="font-mono-label text-[0.75rem] uppercase tracking-wider text-paddy-olive">
                  Evening Bonfire · Orchard Trails
                </span>
                <h3 className="font-editorial text-[1.625rem] font-normal text-roasted-tamarind">
                  Twilight Bonfire &amp; Starlit Walks
                </h3>
                <p className="text-[0.875rem] text-earthy-teak">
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
              <p className="font-mono-label text-[0.75rem] uppercase tracking-[0.12em] text-paddy-olive flex items-center gap-1.5">
                <Icon name="location_on" className="text-[0.9375rem]" />
                <span>Getting Here</span>
              </p>
              <h2 className="font-editorial text-[1.875rem] sm:text-[2.375rem] leading-[1.12] text-roasted-tamarind font-normal">
                Palghar&apos;s Quiet Green Belt
              </h2>
              <p className="text-[0.9063rem] sm:text-[0.9375rem] leading-relaxed text-earthy-teak">
                An easy, scenic 2-hour drive from Mumbai along NH-48, or a
                12-minute cab from Palghar Railway Station.
              </p>
            </div>

            {/* Interactive Map Stage (2nd on mobile right under heading, spans right column on desktop) */}
            <div className="location-right order-2 lg:col-span-7 lg:col-start-6 lg:row-start-1 lg:row-span-2 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono-label text-[0.75rem] uppercase tracking-wider text-earthy-teak truncate">
                  Nandgaon · Palghar
                </span>
                <div role="group" aria-label="Map style" className="inline-flex rounded-lg border border-earthy-teak/20 bg-white p-0.5 shrink-0">
                  <button
                    type="button"
                    aria-pressed={mapView === "map"}
                    onClick={() => setMapView("map")}
                    className={`px-3 py-2 rounded-md text-[0.75rem] font-semibold transition-colors cursor-pointer ${
                      mapView === "map"
                        ? "bg-starlit-banyan-night text-warm-khadi-ivory"
                        : "text-earthy-teak hover:text-roasted-tamarind"
                    }`}
                  >
                    Map
                  </button>
                  <button
                    type="button"
                    aria-pressed={mapView === "satellite"}
                    onClick={() => setMapView("satellite")}
                    className={`px-3 py-2 rounded-md text-[0.75rem] font-semibold transition-colors cursor-pointer ${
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
              <div className="grid grid-cols-3 border-t border-earthy-teak/15 pt-4 gap-3 text-[0.75rem]">
                <div className="flex items-start gap-1.5">
                  <Icon name="train" className="text-[1rem] text-terracotta-ink mt-0.5 shrink-0" />
                  <div>
                    <span className="font-mono-label text-[0.75rem] text-earthy-teak block uppercase">
                      Station
                    </span>
                    <span className="font-semibold text-roasted-tamarind">
                      12 min
                    </span>
                  </div>
                </div>
                <div className="flex items-start gap-1.5">
                  <Icon name="beach_access" className="text-[1rem] text-terracotta-ink mt-0.5 shrink-0" />
                  <div>
                    <span className="font-mono-label text-[0.75rem] text-earthy-teak block uppercase">
                      Nandgaon
                    </span>
                    <span className="font-semibold text-roasted-tamarind">
                      2 min
                    </span>
                  </div>
                </div>
                <div className="flex items-start gap-1.5">
                  <Icon name="directions_car" className="text-[1rem] text-terracotta-ink mt-0.5 shrink-0" />
                  <div>
                    <span className="font-mono-label text-[0.75rem] text-earthy-teak block uppercase">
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
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-starlit-banyan-night text-warm-khadi-ivory hover:bg-roasted-tamarind text-[0.75rem] font-semibold uppercase tracking-[0.06em] transition-colors shadow-xs"
                >
                  <Icon name="directions" className="text-[1.0625rem] text-marigold-dusk" />
                  <span>Get Directions<NewTab /></span>
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Architectural Hospitality Footer */}
      <footer className="on-dark w-full bg-starlit-banyan-night text-warm-khadi-ivory pt-14 pb-8 border-t border-warm-khadi-ivory/10">
        <div className="max-w-6xl mx-auto px-6 lg:px-10">
          <div className="grid grid-cols-1 lg:grid-cols-[1.15fr_1.45fr_1.15fr_0.85fr_1.1fr] gap-y-10 gap-x-6 xl:gap-x-8 pb-12 border-b border-warm-khadi-ivory/12">
            {/* 1. Brand Logo & Tagline */}
            <div className="footer-stagger flex flex-col items-center lg:items-start text-center lg:text-left space-y-3.5">
              <Link href="/" className="inline-flex items-center gap-1">
                <img
                  src="/saanj-agro-tourism-logo.webp"
                  alt="Saanj Agro Tourism Resort home"
                  width={512}
                  height={512}
                  decoding="async"
                  className="w-13 h-13 object-contain shrink-0"
                />
                <SaanjWordMark className="w-16 h-8 bg-warm-khadi-ivory" />
              </Link>
              <p className="text-[0.875rem] text-warm-khadi-ivory/65 leading-relaxed max-w-[230px]">
                Quiet coconut groves, wood-stove meals, and coastal dusk.
              </p>
            </div>

            {/* 2. Contact */}
            <div className="footer-stagger space-y-4">
              <div className="text-center lg:text-left">
                <h3 className="font-editorial text-[1.25rem] leading-tight font-normal tracking-[-0.015em] text-warm-khadi-ivory">
                  Contact
                </h3>
                <span
                  aria-hidden="true"
                  className="block w-6 h-[1.5px] bg-sunset-terracotta/80 mt-1.5 mx-auto lg:mx-0"
                />
              </div>

              <div className="w-fit max-w-xs mx-auto lg:mx-0 space-y-3.5 text-[0.875rem] text-warm-khadi-ivory/85">
                <a
                  href="tel:+919022090230"
                  className="flex items-center gap-3.5 hover:text-white transition-colors group"
                >
                  <span className="w-9 h-9 rounded-full border border-sunset-terracotta/35 bg-sunset-terracotta/10 flex items-center justify-center shrink-0 text-sunset-terracotta group-hover:border-sunset-terracotta transition-colors">
                    <svg
                      viewBox="0 0 24 24"
                      width="15"
                      height="15"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.75"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
                    </svg>
                  </span>
                  <span className="tabular-nums font-medium">+91 90220 90230</span>
                </a>

                <a
                  href={SAANJ_DIRECTIONS_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-start gap-3.5 hover:text-white transition-colors group"
                >
                  <span className="w-9 h-9 rounded-full border border-sunset-terracotta/35 bg-sunset-terracotta/10 flex items-center justify-center shrink-0 text-sunset-terracotta mt-0.5 group-hover:border-sunset-terracotta transition-colors">
                    <svg
                      viewBox="0 0 24 24"
                      width="15"
                      height="15"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.75"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                      <circle cx="12" cy="10" r="3" />
                    </svg>
                  </span>
                  <span className="leading-snug text-warm-khadi-ivory/75 group-hover:text-warm-khadi-ivory transition-colors">
                    Saanj Agro Tourism Resort, Nandgaon–Tarapur Rd, Palghar,
                    Maharashtra 401501<span className="sr-only">, get directions</span>
                    <NewTab />
                  </span>
                </a>
              </div>
            </div>

            {/* 3 & 4. Quick Links + Policies (Side-by-side split on mobile, flat columns on desktop) */}
            <div className="grid grid-cols-2 gap-6 lg:contents">
              {/* Quick Links */}
              <div className="footer-stagger space-y-4">
                <div>
                  <h3 className="font-editorial text-[1.25rem] leading-tight font-normal tracking-[-0.015em] text-warm-khadi-ivory">
                    Quick Links
                  </h3>
                  <span
                    aria-hidden="true"
                    className="block w-6 h-[1.5px] bg-sunset-terracotta/80 mt-1.5"
                  />
                </div>

                <ul className="grid grid-cols-1 min-[360px]:grid-cols-[auto_auto] justify-start gap-x-4 gap-y-2.5 text-[0.875rem] text-warm-khadi-ivory/78">
                  <li>
                    <a href="#tariffs" className="hover:text-white transition-colors">
                      Tariffs
                    </a>
                  </li>
                  <li>
                    <a href="#story" className="hover:text-white transition-colors">
                      Our Story
                    </a>
                  </li>
                  <li>
                    <a
                      href="#experiences"
                      className="hover:text-white transition-colors"
                    >
                      Experiences
                    </a>
                  </li>
                  <li>
                    <a href="#events" className="hover:text-white transition-colors">
                      Events
                    </a>
                  </li>
                  <li>
                    <Link
                      href="/gallery"
                      className="hover:text-white transition-colors"
                    >
                      Gallery
                    </Link>
                  </li>
                  <li>
                    <a href="#reviews" className="hover:text-white transition-colors">
                      Reviews
                    </a>
                  </li>
                  <li>
                    <a href="#location" className="hover:text-white transition-colors">
                      Visit Us
                    </a>
                  </li>
                  <li>
                    <a href="#faq" className="hover:text-white transition-colors">
                      FAQ
                    </a>
                  </li>
                </ul>
              </div>

              {/* Policies */}
              <div className="footer-stagger space-y-4 border-l border-warm-khadi-ivory/10 pl-5 sm:pl-8 lg:border-l-0 lg:pl-0">
                <div>
                  <h3 className="font-editorial text-[1.25rem] leading-tight font-normal tracking-[-0.015em] text-warm-khadi-ivory">
                    Policies
                  </h3>
                  <span
                    aria-hidden="true"
                    className="block w-6 h-[1.5px] bg-sunset-terracotta/80 mt-1.5"
                  />
                </div>

                <ul className="space-y-2.5 text-[0.875rem] text-warm-khadi-ivory/78">
                  <li>
                    <button
                      type="button"
                      onClick={openCookiePreferences}
                      className="text-left hover:text-white transition-colors cursor-pointer"
                    >
                      Privacy &amp; Cookies
                    </button>
                  </li>
                  <li>
                    <a href="#faq" className="hover:text-white transition-colors">
                      Check-In &amp; Rules
                    </a>
                  </li>
                  <li>
                    <a
                      href="/sitemap.xml"
                      className="hover:text-white transition-colors"
                    >
                      Sitemap
                    </a>
                  </li>
                </ul>
              </div>
            </div>

            {/* 5. Connect With Us */}
            <div className="footer-stagger space-y-4">
              <div className="text-center lg:text-left">
                <h3 className="font-editorial text-[1.25rem] leading-tight font-normal tracking-[-0.015em] text-warm-khadi-ivory">
                  Connect With Us
                </h3>
                <span
                  aria-hidden="true"
                  className="block w-6 h-[1.5px] bg-sunset-terracotta/80 mt-1.5 mx-auto lg:mx-0"
                />
              </div>

              <div className="flex items-center justify-center lg:justify-start gap-2.5">
                <a
                  href="https://www.instagram.com/saanj_resort?igsh=MWN4Mm82bnYwajB4cw=="
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Saanj Resort on Instagram (opens in a new tab)"
                  className="w-10 h-10 rounded-full bg-gradient-to-tr from-[#f09433] via-[#dc2743] to-[#bc1888] text-white flex items-center justify-center hover:scale-105 transition-transform shadow-xs"
                >
                  <svg
                    viewBox="0 0 24 24"
                    width="18"
                    height="18"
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
                </a>

                <a
                  href={`https://wa.me/919022090230?text=${encodeURIComponent(
                    "Hi Saanj Agro Tourism! I'd like to enquire about a stay / day picnic."
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Chat on WhatsApp (opens in a new tab)"
                  className="w-10 h-10 rounded-full bg-[#25D366] text-roasted-tamarind flex items-center justify-center hover:scale-105 transition-transform shadow-xs"
                >
                  <WhatsAppBrandIcon size={20} />
                </a>

                <a
                  href="https://youtube.com/@saanjresort?feature=shared"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Saanj Resort on YouTube (opens in a new tab)"
                  className="w-10 h-10 rounded-full bg-[#FF0000] text-white flex items-center justify-center hover:scale-105 transition-transform shadow-xs"
                >
                  <svg
                    viewBox="0 0 24 24"
                    width="18"
                    height="18"
                    fill="currentColor"
                    aria-hidden="true"
                  >
                    <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
                  </svg>
                </a>

                <a
                  href="tel:+919022090230"
                  aria-label="Call +91 90220 90230"
                  className="w-10 h-10 rounded-full border border-sunset-terracotta/40 bg-sunset-terracotta/12 text-sunset-terracotta flex items-center justify-center hover:bg-sunset-terracotta hover:text-white hover:scale-105 transition-all"
                >
                  <svg
                    viewBox="0 0 24 24"
                    width="16"
                    height="16"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.75"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
                  </svg>
                </a>
              </div>
            </div>
          </div>

          {/* Bottom Legal Strip */}
          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-2.5 text-[0.75rem] text-warm-khadi-ivory/55 text-center sm:text-left">
            <span>
              © 2026 Saanj Agro Tourism Resort. All rights reserved.
            </span>
            <span>
              Developed with care by{" "}
              <a
                href="https://gitesh.is-a.dev/"
                target="_blank"
                rel="noopener"
                className="text-marigold-dusk hover:text-warm-khadi-ivory underline decoration-marigold-dusk/35 underline-offset-4 transition-colors font-medium"
              >
                Gitesh
                <NewTab />
              </a>{" "}
              <span aria-hidden="true">👨‍💻</span>
            </span>
          </div>
        </div>
      </footer>

    </div>
  );
}
