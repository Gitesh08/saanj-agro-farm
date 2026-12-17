"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import {
  OPEN_COOKIE_NOTICE_EVENT,
  readConsent,
  saveConsent,
  type ConsentChoice,
} from "@/lib/consent";

export default function CookieNotice() {
  const [visible, setVisible] = useState(false);
  const [savedChoice, setSavedChoice] = useState<ConsentChoice | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const existing = readConsent();
    let timer: ReturnType<typeof setTimeout> | null = null;
    let scrolledTriggered = false;

    const showNotice = () => {
      const latest = readConsent();
      setSavedChoice(latest?.choice ?? null);
      setVisible(true);
    };

    const onOpenRequest = () => showNotice();
    window.addEventListener(OPEN_COOKIE_NOTICE_EVENT, onOpenRequest);

    if (!existing) {
      // Delay briefly or reveal gently once visitor begins scrolling past hero
      timer = setTimeout(() => {
        if (!scrolledTriggered) {
          scrolledTriggered = true;
          showNotice();
        }
      }, 2400);

      const onScroll = () => {
        if (!scrolledTriggered && window.scrollY > 120) {
          scrolledTriggered = true;
          if (timer) clearTimeout(timer);
          showNotice();
          window.removeEventListener("scroll", onScroll);
        }
      };
      window.addEventListener("scroll", onScroll, { passive: true });

      return () => {
        if (timer) clearTimeout(timer);
        window.removeEventListener("scroll", onScroll);
        window.removeEventListener(OPEN_COOKIE_NOTICE_EVENT, onOpenRequest);
      };
    }

    return () => {
      window.removeEventListener(OPEN_COOKIE_NOTICE_EVENT, onOpenRequest);
    };
  }, []);

  useEffect(() => {
    if (!visible || !cardRef.current) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    gsap.fromTo(
      cardRef.current,
      { y: 18, opacity: 0 },
      {
        y: 0,
        opacity: 1,
        duration: 0.38,
        ease: "power3.out",
        clearProps: "transform,opacity",
      }
    );
  }, [visible]);

  const handleDecision = (choice: ConsentChoice) => {
    saveConsent(choice);
    setSavedChoice(choice);

    if (
      cardRef.current &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      gsap.to(cardRef.current, {
        y: 12,
        opacity: 0,
        duration: 0.22,
        ease: "power2.in",
        onComplete: () => setVisible(false),
      });
    } else {
      setVisible(false);
    }
  };

  if (!visible) return null;

  return (
    <aside
      ref={cardRef}
      role="dialog"
      aria-label="Cookie and Privacy Preferences"
      className="fixed bottom-4 left-4 right-4 sm:right-auto sm:left-6 sm:bottom-6 sm:w-[385px] z-40 rounded-2xl bg-warm-khadi-ivory/95 backdrop-blur-md border border-earthy-teak/20 shadow-[0_14px_36px_rgba(35,27,21,0.16)] p-4 sm:p-5 text-roasted-tamarind"
    >
      {/* Top Row: Minimal Sun Emblem + Label + Close */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span
            aria-hidden="true"
            className="w-7 h-7 rounded-full bg-sandstone-courtyard border border-earthy-teak/15 flex items-center justify-center shrink-0"
          >
            <svg viewBox="0 0 24 24" width="15" height="15" fill="none">
              <circle cx="12" cy="13" r="4.5" fill="#C85A32" />
              <path
                d="M4 17.5 Q12 14 20 17.5"
                stroke="#556B45"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>
          </span>
          <div>
            <span className="font-mono-label text-[10px] uppercase tracking-[0.14em] text-sunset-terracotta font-semibold block leading-none">
              Privacy &amp; Cookies
            </span>
            <h2 className="font-editorial text-[19px] leading-snug text-roasted-tamarind font-normal mt-0.5">
              Your privacy at Saanj
            </h2>
          </div>
        </div>

        <button
          type="button"
          onClick={() => handleDecision(savedChoice ?? "essential")}
          aria-label="Dismiss privacy notice"
          className="w-7 h-7 rounded-lg text-earthy-teak hover:text-roasted-tamarind hover:bg-sandstone-courtyard/60 flex items-center justify-center transition-colors cursor-pointer shrink-0"
        >
          <span className="material-symbols-outlined text-[17px]">close</span>
        </button>
      </div>

      <p className="text-[12.5px] leading-[1.6] text-earthy-teak mt-2.5">
        Essential cookies keep booking flows, stay confirmations, and invoices
        working smoothly. With your permission, we also use site analytics to
        understand guest interests and improve how you plan your stay.
      </p>

      <div className="mt-3.5 pt-3 border-t border-earthy-teak/12 flex items-center gap-2">
        <button
          type="button"
          onClick={() => handleDecision("essential")}
          className={`flex-1 h-9 px-3 rounded-lg border text-[12px] font-medium transition-colors cursor-pointer ${
            savedChoice === "essential"
              ? "border-roasted-tamarind bg-sandstone-courtyard text-roasted-tamarind"
              : "border-earthy-teak/25 bg-white/75 text-earthy-teak hover:text-roasted-tamarind hover:bg-sandstone-courtyard/50"
          }`}
        >
          Essential Only
        </button>
        <button
          type="button"
          onClick={() => handleDecision("accepted")}
          className="flex-1 h-9 px-3 rounded-lg bg-starlit-banyan-night hover:bg-roasted-tamarind text-warm-khadi-ivory text-[12px] font-semibold transition-colors cursor-pointer"
        >
          Accept All
        </button>
      </div>
    </aside>
  );
}
