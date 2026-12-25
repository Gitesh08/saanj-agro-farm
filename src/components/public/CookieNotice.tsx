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
  const cardRef = useRef<HTMLElement>(null);
  /** The footer link that reopened the notice, so focus can go back to it. */
  const openerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const existing = readConsent();
    let timer: ReturnType<typeof setTimeout> | null = null;
    let scrolledTriggered = false;

    const showNotice = () => {
      const latest = readConsent();
      setSavedChoice(latest?.choice ?? null);
      setVisible(true);
    };

    const onOpenRequest = () => {
      openerRef.current = document.activeElement as HTMLElement | null;
      cardRef.current?.focus(); // already on screen
      showNotice();
    };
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

  // While the bar is up, leave room for it so it never sits on top of the focused link.
  useEffect(() => {
    const bar = cardRef.current;
    if (!visible || !bar) return;
    if (openerRef.current) bar.focus();
    const root = document.documentElement;
    const observer = new ResizeObserver(() =>
      root.style.setProperty("--cookie-bar", `${bar.offsetHeight}px`)
    );
    observer.observe(bar);
    return () => {
      observer.disconnect();
      root.style.removeProperty("--cookie-bar");
      openerRef.current?.focus();
      openerRef.current = null;
    };
  }, [visible]);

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
    <section
      ref={cardRef}
      tabIndex={-1}
      aria-label="Cookie preferences"
      onKeyDown={(e) => e.key === "Escape" && handleDecision(savedChoice ?? "essential")}
      className="fixed inset-x-0 bottom-0 z-40 bg-warm-khadi-ivory border-t border-earthy-teak/20 shadow-[0_-6px_24px_rgba(35,27,21,0.12)] text-roasted-tamarind"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-12 py-2.5 flex flex-col md:flex-row md:items-center gap-2 md:gap-6">
        <p className="flex-1 text-[0.8125rem] leading-snug text-earthy-teak">
          Essential cookies keep bookings working. May we also use analytics to
          improve the site?
        </p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => handleDecision("essential")}
            className={`flex-1 md:flex-none h-11 px-5 rounded-lg border text-[0.8125rem] font-medium whitespace-nowrap transition-colors cursor-pointer ${
              savedChoice === "essential"
                ? "border-roasted-tamarind bg-sandstone-courtyard text-roasted-tamarind"
                : "border-earthy-teak/60 bg-white text-roasted-tamarind hover:bg-sandstone-courtyard/50"
            }`}
          >
            Essential Only
          </button>
          <button
            type="button"
            onClick={() => handleDecision("accepted")}
            className="flex-1 md:flex-none h-11 px-5 rounded-lg bg-starlit-banyan-night hover:bg-roasted-tamarind text-warm-khadi-ivory text-[0.8125rem] font-semibold whitespace-nowrap transition-colors cursor-pointer"
          >
            Accept All
          </button>
        </div>
      </div>
    </section>
  );
}
