"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { readDb } from "@/lib/store";
import type { GallerySlot, PackageRate } from "@/lib/types";
import AmenitiesSection from "./AmenitiesSection";
import FaqSection from "./FaqSection";
import GallerySection from "./GallerySection";
import ReviewsSection from "./ReviewsSection";
import SaanjSunDial from "./SaanjSunDial";
import SaanjWordMark from "./SaanjWordMark";
import TariffCards from "./TariffCards";

gsap.registerPlugin(ScrollTrigger);

interface PublicHomeClientProps {
  packages: PackageRate[];
  gallerySlots: GallerySlot[];
}

const SAANJ_LAT = "19.7523666";
const SAANJ_LNG = "72.6871944";
const SAANJ_DIRECTIONS_URL = `https://www.google.com/maps/dir/?api=1&destination=${SAANJ_LAT},${SAANJ_LNG}`;

function SahyadriDivider() {
  return (
    <div className="w-full max-w-5xl mx-auto px-6 py-2 flex items-center justify-center gap-4">
      <div className="flex-1 h-px bg-earthy-teak/15" />
      <svg
        aria-hidden="true"
        className="w-24 h-10 shrink-0"
        fill="none"
        viewBox="0 0 120 48"
        xmlns="http://www.w3.org/2000/svg"
      >
        <circle cx="60" cy="26" fill="#D99B38" fillOpacity="0.2" r="13" />
        <path
          d="M48 28 A12 12 0 0 1 72 28"
          stroke="#C85A32"
          strokeLinecap="round"
          strokeWidth="1.5"
        />
        <path
          d="M12 36 Q38 18 62 32 T108 36"
          stroke="#556B45"
          strokeLinecap="round"
          strokeWidth="1.5"
        />
      </svg>
      <div className="flex-1 h-px bg-earthy-teak/15" />
    </div>
  );
}

export default function PublicHomeClient({
  packages: initialPackages,
  gallerySlots: initialGallerySlots,
}: PublicHomeClientProps) {
  const [packages, setPackages] = useState<PackageRate[]>(initialPackages);
  const [gallerySlots, setGallerySlots] =
    useState<GallerySlot[]>(initialGallerySlots);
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
      // Hero staggered entrance
      gsap.from(".gsap-hero-item", {
        y: 22,
        opacity: 0,
        duration: 0.75,
        stagger: 0.1,
        ease: "power3.out",
        clearProps: "transform",
      });

      // Subtle hero background parallax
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

      // Scroll-triggered section reveals
      gsap.utils.toArray<HTMLElement>(".gsap-reveal").forEach((el) => {
        gsap.from(el, {
          y: 24,
          opacity: 0,
          duration: 0.65,
          ease: "power2.out",
          clearProps: "transform",
          scrollTrigger: {
            trigger: el,
            start: "top 86%",
            once: true,
          },
        });
      });

      // Staggered experience cards
      gsap.from(".gsap-exp-card", {
        y: 20,
        opacity: 0,
        duration: 0.6,
        stagger: 0.12,
        ease: "power2.out",
        clearProps: "transform",
        scrollTrigger: {
          trigger: ".gsap-exp-grid",
          start: "top 84%",
          once: true,
        },
      });
    }, rootRef);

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
      {/* Header: transparent over hero, warm khadi ivory once scrolled past hero */}
      <header
        className={`fixed top-0 w-full z-50 transition-all duration-300 ${
          scrolledPastHero || mobileMenuOpen
            ? "bg-warm-khadi-ivory/95 backdrop-blur-md border-b border-roasted-tamarind/10 shadow-xs"
            : "bg-transparent border-b border-transparent"
        }`}
      >
        <div className="h-16 max-w-6xl mx-auto px-6 lg:px-12 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-0">
            <img
              src="/saanj-agro-tourism-logo.webp"
              alt="Saanj Agro Tourism Logo"
              className="h-12 sm:h-14 w-auto object-contain"
            />
            <SaanjWordMark
              className={`-ml-0.5 w-16 h-8 transition-colors duration-300 ${
                scrolledPastHero || mobileMenuOpen
                  ? "bg-roasted-tamarind"
                  : "bg-white"
              }`}
            />
          </Link>

          <div className="flex items-center gap-6">
            <nav
              className={`hidden md:flex items-center gap-5 text-[13px] font-medium transition-colors duration-300 ${
                scrolledPastHero ? "text-earthy-teak" : "text-white/90"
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
                className={`md:hidden w-9 h-9 rounded-lg border flex items-center justify-center transition-colors cursor-pointer ${
                  scrolledPastHero || mobileMenuOpen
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
              <h1 className="gsap-hero-item font-editorial text-[32px] sm:text-[46px] lg:text-[56px] leading-[1.06] tracking-[-0.02em] text-warm-khadi-ivory font-normal">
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

        {/* 2. Editorial Story + Architectural 4-Column Ledger Strip */}
        <section className="gsap-reveal w-full max-w-6xl mx-auto px-6 lg:px-12 py-16 lg:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-x-12 lg:gap-y-6 items-center">
            {/* Heading (First on mobile, top-right on desktop) */}
            <div className="order-1 lg:col-span-6 lg:col-start-7">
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
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="absolute bottom-0 right-0 w-36 h-36 sm:w-44 sm:h-44 rounded-xl overflow-hidden shadow-lg bg-warm-khadi-ivory p-1.5 border border-earthy-teak/15">
                <img
                  src={chaiImage}
                  alt="Saanj Agro Tourism Resort courtyard detail"
                  decoding="sync"
                  className="w-full h-full object-cover rounded-lg"
                />
              </div>
            </div>

            {/* Narrative + Ledger (Third on mobile, bottom-right on desktop) */}
            <div className="order-3 lg:col-span-6 lg:col-start-7 flex flex-col gap-6">
              <p className="text-[16px] leading-[1.7] text-earthy-teak">
                Tucked away in a lush coconut valley among paddy fields, Saanj
                is our family&apos;s quiet farmstead. Afternoons drift by in the
                freshwater pool and evenings gather around crackling chulha
                embers, puffed jowar bhakri, and clay kulhad chai.
              </p>

              {/* Hairline Architectural Ledger Strip with Icons */}
              <div className="grid grid-cols-3 border-y border-earthy-teak/15 py-4 gap-4">
                <div className="flex items-start gap-2">
                  <span className="material-symbols-outlined text-[18px] text-sunset-terracotta mt-0.5 shrink-0">
                    history
                  </span>
                  <div>
                    <span className="font-mono-label text-[10px] uppercase text-earthy-teak block">
                      Est. 2016
                    </span>
                    <span className="text-[16px] sm:text-[17px] font-semibold text-roasted-tamarind leading-snug">
                      10+ Years
                    </span>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <span className="material-symbols-outlined text-[18px] text-sunset-terracotta mt-0.5 shrink-0">
                    groups
                  </span>
                  <div>
                    <span className="font-mono-label text-[10px] uppercase text-earthy-teak block">
                      Families Hosted
                    </span>
                    <span className="text-[16px] sm:text-[17px] font-semibold text-roasted-tamarind leading-snug">
                      12,000+
                    </span>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <span className="material-symbols-outlined text-[18px] text-sunset-terracotta mt-0.5 shrink-0">
                    beach_access
                  </span>
                  <div>
                    <span className="font-mono-label text-[10px] uppercase text-earthy-teak block">
                      Nandgaon Beach
                    </span>
                    <span className="text-[16px] sm:text-[17px] font-semibold text-roasted-tamarind leading-snug">
                      2 min Walk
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
              <h2 className="font-editorial text-[32px] sm:text-[40px] leading-[1.12] tracking-[-0.015em] text-roasted-tamarind font-normal">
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
                  className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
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
                  className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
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
                  className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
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
                  className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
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

          {/* Dark Anchor Card: Wood-Stove Kitchen & Boisar Pickup */}
          <div className="gsap-reveal w-full bg-starlit-banyan-night text-warm-khadi-ivory rounded-xl p-8 lg:p-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="flex flex-col gap-1.5 max-w-xl">
              <span className="font-mono-label text-[11px] uppercase tracking-[0.1em] text-marigold-dusk">
                Wood-Stove Kitchen · Boisar Station Pickup
              </span>
              <h3 className="font-editorial text-[30px] sm:text-[36px] leading-[1.15] text-warm-khadi-ivory font-normal">
                Home-Cooked Chulha Meals &amp; Coastal Seafood
              </h3>
              <p className="text-[14px] text-warm-khadi-ivory/75">
                Enjoy authentic wood-stove Veg &amp; Non-Veg meals, campfire
                evenings, pool &amp; rain dance, plus Boisar Railway Station
                pickup and drop on our 24 Hours Stay package.
              </p>
            </div>
            <a
              href="https://wa.me/919800000000?text=Hi%20Saanj%20Team%2C%20I%20would%20like%20to%20book%20a%20stay%20or%20full%20day%20picnic."
              target="_blank"
              rel="noopener noreferrer"
              className="px-6 py-3.5 rounded-lg bg-paddy-olive text-white text-[13px] font-semibold uppercase tracking-[0.06em] hover:bg-tertiary transition-colors shrink-0"
            >
              Inquire on WhatsApp
            </a>
          </div>
        </section>

        <SahyadriDivider />

        {/* 4. Interactive Saanj Sun-Dial */}
        <SaanjSunDial />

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

        {/* 8. Guest Reviews */}
        <ReviewsSection />

        {/* 9. Frequently Asked Questions */}
        <FaqSection />

        {/* 10. Palghar Location */}
        <section
          id="location"
          className="gsap-reveal w-full max-w-6xl mx-auto px-6 lg:px-12 pb-20 lg:pb-24"
        >
          <div className="bg-sandstone-courtyard/80 border border-earthy-teak/15 rounded-xl p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-5 flex flex-col gap-4">
              <p className="font-mono-label text-[11px] uppercase tracking-[0.12em] text-paddy-olive flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[15px]">
                  location_on
                </span>
                <span>Getting Here</span>
              </p>
              <h2 className="font-editorial text-[32px] sm:text-[38px] leading-[1.15] text-roasted-tamarind font-normal">
                Palghar&apos;s Quiet Green Belt
              </h2>
              <p className="text-[15px] text-earthy-teak">
                An easy, scenic 2-hour drive from Mumbai along NH-48, or a
                12-minute cab from Palghar Railway Station.
              </p>
              <div className="grid grid-cols-3 border-t border-earthy-teak/15 pt-4 gap-3 text-[12px]">
                <div className="flex items-start gap-1.5">
                  <span className="material-symbols-outlined text-[16px] text-sunset-terracotta mt-0.5">
                    train
                  </span>
                  <div>
                    <span className="font-mono-label text-[10px] text-earthy-teak block uppercase">
                      Station
                    </span>
                    <span className="font-medium">12 min</span>
                  </div>
                </div>
                <div className="flex items-start gap-1.5">
                  <span className="material-symbols-outlined text-[16px] text-sunset-terracotta mt-0.5">
                    beach_access
                  </span>
                  <div>
                    <span className="font-mono-label text-[10px] text-earthy-teak block uppercase">
                      Nandgaon
                    </span>
                    <span className="font-medium">2 min</span>
                  </div>
                </div>
                <div className="flex items-start gap-1.5">
                  <span className="material-symbols-outlined text-[16px] text-sunset-terracotta mt-0.5">
                    directions_car
                  </span>
                  <div>
                    <span className="font-mono-label text-[10px] text-earthy-teak block uppercase">
                      Mumbai
                    </span>
                    <span className="font-medium">2 hrs</span>
                  </div>
                </div>
              </div>

              <div className="pt-2">
                <a
                  href={SAANJ_DIRECTIONS_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-starlit-banyan-night text-warm-khadi-ivory hover:bg-roasted-tamarind text-[12px] font-semibold uppercase tracking-[0.06em] transition-colors shadow-xs"
                >
                  <span className="material-symbols-outlined text-[17px] text-marigold-dusk">
                    directions
                  </span>
                  <span>Get Directions</span>
                </a>
              </div>
            </div>
            <div className="lg:col-span-7 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="font-mono-label text-[10px] uppercase tracking-wider text-earthy-teak">
                  Saanj Agro Tourism Resort · Nandgaon, Palghar
                </span>
                <div className="inline-flex rounded-lg border border-earthy-teak/20 bg-white p-0.5">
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

              <div className="w-full h-72 sm:h-80 rounded-xl border border-earthy-teak/15 overflow-hidden bg-sandstone-courtyard shadow-2xs">
                <iframe
                  title="Saanj Agro Tourism Resort Location"
                  src={`https://maps.google.com/maps?q=${SAANJ_LAT},${SAANJ_LNG}&hl=en&z=${
                    mapView === "satellite" ? "18" : "16"
                  }&t=${mapView === "satellite" ? "k" : "m"}&output=embed`}
                  className="w-full h-full border-0"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  allowFullScreen
                />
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
            <div className="md:col-span-5 space-y-4">
              <Link href="/" className="inline-flex items-center gap-1">
                <img
                  src="/saanj-agro-tourism-logo.webp"
                  alt="Saanj Agro Tourism Logo"
                  className="h-14 w-auto object-contain"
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
              <div className="flex items-center gap-2.5 pt-2">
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
            <div className="md:col-span-3 space-y-3">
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
            <div className="md:col-span-4 space-y-3">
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
              </div>
            </div>
          </div>

          {/* Bottom Bar */}
          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-[12px] text-warm-khadi-ivory/60">
            <span>
              © 2026 Saanj Agro Tourism Resort, Palghar. All rights reserved.
            </span>
            <Link
              href="/admin/login"
              className="text-warm-khadi-ivory/80 hover:text-marigold-dusk transition-colors font-semibold"
            >
              Owner Login →
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
