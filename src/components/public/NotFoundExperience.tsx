"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import gsap from "gsap";
import SaanjWordMark from "@/components/public/SaanjWordMark";

const REDIRECT_SECONDS = 5;
const RING_RADIUS = 18;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

export default function NotFoundExperience() {
  const router = useRouter();
  const [secondsLeft, setSecondsLeft] = useState(REDIRECT_SECONDS);
  const [paused, setPaused] = useState(false);

  const stageRef = useRef<HTMLDivElement>(null);
  const palmLeftRef = useRef<SVGGElement>(null);
  const palmRightRef = useRef<SVGGElement>(null);
  const sunRef = useRef<SVGCircleElement>(null);

  useEffect(() => {
    if (paused) return;
    if (secondsLeft <= 0) {
      router.replace("/");
      return;
    }
    const timer = setTimeout(() => {
      setSecondsLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearTimeout(timer);
  }, [secondsLeft, paused, router]);

  useEffect(() => {
    if (!stageRef.current) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const ctx = gsap.context(() => {
      gsap.from(".nf-reveal", {
        y: 16,
        opacity: 0,
        duration: 0.55,
        stagger: 0.08,
        ease: "power2.out",
        clearProps: "transform,opacity",
      });

      if (palmLeftRef.current) {
        gsap.to(palmLeftRef.current, {
          rotation: 2.2,
          transformOrigin: "30% 95%",
          duration: 3.4,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
        });
      }

      if (palmRightRef.current) {
        gsap.to(palmRightRef.current, {
          rotation: -2,
          transformOrigin: "70% 95%",
          duration: 3.8,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
        });
      }

      if (sunRef.current) {
        gsap.to(sunRef.current, {
          y: 3,
          duration: 4.2,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
        });
      }
    }, stageRef);

    return () => ctx.revert();
  }, []);

  const progressRatio = secondsLeft / REDIRECT_SECONDS;
  const strokeDashoffset = RING_CIRCUMFERENCE * (1 - progressRatio);

  return (
    <div
      ref={stageRef}
      className="min-h-[100dvh] bg-warm-khadi-ivory text-roasted-tamarind font-jakarta flex flex-col justify-between overflow-x-hidden"
    >
      {/* Top Bar */}
      <header className="w-full border-b border-roasted-tamarind/10 bg-warm-khadi-ivory/95 backdrop-blur-md">
        <div className="h-16 max-w-5xl mx-auto px-5 sm:px-8 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-0.5">
            <img
              src="/saanj-agro-tourism-logo.webp"
              alt="Saanj Agro Tourism Logo"
              width={512}
              height={512}
              decoding="async"
              className="w-11 h-11 sm:w-12 sm:h-12 object-contain shrink-0"
            />
            <SaanjWordMark className="-ml-0.5 w-15 h-7 sm:w-16 sm:h-8 bg-roasted-tamarind" />
          </Link>

          <span className="font-mono-label text-[11px] uppercase tracking-[0.12em] text-earthy-teak">
            Nandgaon · Palghar
          </span>
        </div>
      </header>

      {/* Main Editorial Dusk 404 Card */}
      <main className="flex-1 flex items-center justify-center px-4 py-8 sm:px-6 sm:py-12">
        <div className="w-full max-w-xl bg-white/90 border border-earthy-teak/15 rounded-2xl p-6 sm:p-10 shadow-xs text-center space-y-6">
          {/* Custom Dusk Coastal Homestead Vector */}
          <div className="nf-reveal mx-auto w-full max-w-[300px] rounded-xl overflow-hidden border border-earthy-teak/12 bg-warm-khadi-ivory">
            <svg
              viewBox="0 0 320 170"
              className="w-full h-auto block"
              role="img"
              aria-label="Illustration of Saanj coastal dusk with coconut palms and 404 wooden signpost"
            >
              <defs>
                <linearGradient id="saanjDuskSky" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#EDE4D5" />
                  <stop offset="55%" stopColor="#F5D3A8" />
                  <stop offset="100%" stopColor="#D99B38" stopOpacity="0.45" />
                </linearGradient>
                <linearGradient id="saanjHorizonWater" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#556B45" stopOpacity="0.22" />
                  <stop offset="100%" stopColor="#231B15" stopOpacity="0.1" />
                </linearGradient>
              </defs>

              {/* Sky */}
              <rect width="320" height="170" fill="url(#saanjDuskSky)" />

              {/* Soft Dusk Sun */}
              <circle
                ref={sunRef}
                cx="160"
                cy="96"
                r="28"
                fill="#C85A32"
                fillOpacity="0.88"
              />
              <circle
                cx="160"
                cy="96"
                r="40"
                fill="#D99B38"
                fillOpacity="0.22"
              />

              {/* Coastal Sea Band */}
              <rect
                x="0"
                y="112"
                width="320"
                height="24"
                fill="url(#saanjHorizonWater)"
              />
              <line
                x1="0"
                y1="112"
                x2="320"
                y2="112"
                stroke="#64564A"
                strokeOpacity="0.25"
                strokeWidth="1"
              />

              {/* Gently swaying Left Coconut Palm */}
              <g ref={palmLeftRef}>
                <path
                  d="M46 146 Q56 105 68 72"
                  stroke="#231B15"
                  strokeWidth="4.2"
                  strokeLinecap="round"
                  fill="none"
                />
                <path
                  d="M68 72 Q42 58 26 72 M68 72 Q52 46 36 44 M68 72 Q78 44 96 52 M68 72 Q94 64 102 80"
                  stroke="#556B45"
                  strokeWidth="2.6"
                  strokeLinecap="round"
                  fill="none"
                />
              </g>

              {/* Gently swaying Right Coconut Palm */}
              <g ref={palmRightRef}>
                <path
                  d="M276 146 Q266 108 256 76"
                  stroke="#231B15"
                  strokeWidth="3.8"
                  strokeLinecap="round"
                  fill="none"
                />
                <path
                  d="M256 76 Q230 62 218 76 M256 76 Q242 50 226 48 M256 76 Q268 48 286 56 M256 76 Q282 68 294 82"
                  stroke="#556B45"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  fill="none"
                />
              </g>

              {/* Rolling Lawn Ground */}
              <path
                d="M0 132 Q160 124 320 134 L320 170 L0 170 Z"
                fill="#1B1714"
              />

              {/* Courtyard Trail Signpost */}
              <g transform="translate(136, 98)">
                <rect x="21" y="18" width="5" height="36" rx="1.5" fill="#64564A" />
                <path
                  d="M0 6 L44 6 L54 16 L44 26 L0 26 Z"
                  fill="#F7F2EA"
                  stroke="#C85A32"
                  strokeWidth="1.5"
                />
                <text
                  x="24"
                  y="19.5"
                  textAnchor="middle"
                  fill="#231B15"
                  fontSize="11"
                  fontWeight="600"
                  fontFamily="IBM Plex Mono, monospace"
                  letterSpacing="1.2"
                >
                  404
                </text>
              </g>
            </svg>
          </div>

          {/* Editorial Messaging */}
          <div className="nf-reveal space-y-2.5">
            <p className="font-mono-label text-[11px] uppercase tracking-[0.14em] text-sunset-terracotta font-semibold">
              Error 404 · Trail Off-Route
            </p>
            <h1 className="font-editorial text-[32px] sm:text-[42px] text-roasted-tamarind leading-[1.1] font-normal">
              This path wanders past the grove.
            </h1>
            <p className="text-[14px] sm:text-[15px] text-earthy-teak leading-relaxed max-w-md mx-auto">
              The page you followed doesn&apos;t exist at the farmstead. We&apos;ll bring you straight back to the Saanj home courtyard.
            </p>
          </div>

          {/* 5-Second Live Countdown Ring */}
          <div className="nf-reveal inline-flex items-center gap-3 px-4 py-2.5 rounded-xl bg-warm-khadi-ivory/80 border border-earthy-teak/15">
            <div className="relative w-11 h-11 flex items-center justify-center shrink-0">
              <svg className="w-11 h-11 -rotate-90" viewBox="0 0 44 44" aria-hidden="true">
                <circle
                  cx="22"
                  cy="22"
                  r={RING_RADIUS}
                  fill="none"
                  stroke="#EDE4D5"
                  strokeWidth="3"
                />
                <circle
                  cx="22"
                  cy="22"
                  r={RING_RADIUS}
                  fill="none"
                  stroke="#C85A32"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeDasharray={RING_CIRCUMFERENCE}
                  strokeDashoffset={strokeDashoffset}
                  className="transition-[stroke-dashoffset] duration-700 ease-linear"
                />
              </svg>
              <span className="absolute font-mono-label text-[13px] font-semibold text-roasted-tamarind tabular-nums">
                {secondsLeft}
              </span>
            </div>

            <div className="text-left">
              <p className="text-[12.5px] font-semibold text-roasted-tamarind">
                {paused
                  ? "Auto-redirect paused"
                  : `Redirecting home in ${secondsLeft} ${
                      secondsLeft === 1 ? "second" : "seconds"
                    }`}
              </p>
              <button
                type="button"
                onClick={() => setPaused((p) => !p)}
                className="font-mono-label text-[11px] text-sunset-terracotta hover:underline cursor-pointer"
              >
                {paused ? "Resume timer" : "Stay on this page"}
              </button>
            </div>
          </div>

          {/* Primary & Secondary Actions */}
          <div className="nf-reveal flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2.5 pt-1">
            <Link
              href="/"
              className="inline-flex items-center justify-center gap-2 h-11 px-6 rounded-xl bg-sunset-terracotta hover:bg-primary text-white text-[13px] font-semibold tracking-[0.04em] transition-colors"
            >
              <span>Return to Home</span>
              <span className="material-symbols-outlined text-[18px] leading-none">
                arrow_forward
              </span>
            </Link>

            <Link
              href="/gallery"
              className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-xl bg-warm-khadi-ivory hover:bg-sandstone-courtyard border border-earthy-teak/20 text-roasted-tamarind text-[13px] font-medium transition-colors"
            >
              <span className="material-symbols-outlined text-[17px] leading-none">
                photo_library
              </span>
              <span>Photo Gallery</span>
            </Link>
          </div>
        </div>
      </main>

      {/* Quiet Footer */}
      <footer className="py-5 px-5 text-center border-t border-roasted-tamarind/10">
        <p className="text-[12px] text-earthy-teak">
          Saanj Agro Tourism Resort ·{" "}
          <Link href="/#tariffs" className="text-roasted-tamarind underline underline-offset-4 hover:text-sunset-terracotta">
            View Packages
          </Link>
        </p>
      </footer>
    </div>
  );
}
