"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import gsap from "gsap";
import {
  dismissToast,
  endRouteTransition,
  useAdminToasts,
  useRouteTransitioning,
  type AdminToastItem,
} from "@/lib/adminToast";

function ToastCard({ item }: { item: AdminToastItem }) {
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = cardRef.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const tween = gsap.fromTo(
      el,
      { y: 12, opacity: 0, scale: 0.98 },
      { y: 0, opacity: 1, scale: 1, duration: 0.24, ease: "power2.out", clearProps: "transform" }
    );
    return () => {
      tween.kill();
    };
  }, []);

  const icon =
    item.tone === "success"
      ? "check_circle"
      : item.tone === "error"
      ? "error"
      : item.tone === "loading"
      ? "progress_activity"
      : "info";

  const iconClass =
    item.tone === "success"
      ? "text-emerald-400"
      : item.tone === "error"
      ? "text-red-400"
      : item.tone === "loading"
      ? "text-marigold-dusk animate-spin"
      : "text-marigold-dusk";

  const borderClass =
    item.tone === "error"
      ? "border-red-400/35"
      : item.tone === "loading"
      ? "border-marigold-dusk/35"
      : "border-white/12";

  return (
    <div
      ref={cardRef}
      role={item.tone === "error" ? "alert" : "status"}
      aria-live="polite"
      className={`pointer-events-auto flex items-start gap-2.5 bg-starlit-banyan-night text-warm-khadi-ivory border ${borderClass} px-4 py-3 rounded-xl shadow-xl`}
    >
      <span
        className={`material-symbols-outlined text-[19px] leading-none mt-0.5 shrink-0 ${iconClass}`}
      >
        {icon}
      </span>

      <div className="flex-1 min-w-0">
        <p className="text-[13px] font-medium leading-snug">{item.title}</p>
        {item.detail && (
          <p className="text-[11.5px] text-warm-khadi-ivory/70 leading-snug mt-0.5 break-words">
            {item.detail}
          </p>
        )}
      </div>

      {item.action && (
        <button
          type="button"
          onClick={() => {
            dismissToast(item.id);
            item.action?.run();
          }}
          className="self-center shrink-0 -my-1 min-h-9 px-2.5 rounded-md text-[13px] font-semibold text-marigold-dusk hover:bg-white/10 cursor-pointer transition-colors"
        >
          {item.action.label}
        </button>
      )}

      {item.tone !== "loading" && (
        <button
          type="button"
          onClick={() => dismissToast(item.id)}
          aria-label="Dismiss notification"
          className="inline-flex items-center justify-center p-1 -mr-1.5 -mt-0.5 rounded-md text-warm-khadi-ivory/50 hover:text-warm-khadi-ivory hover:bg-white/10 cursor-pointer shrink-0 transition-colors"
        >
          <span className="material-symbols-outlined text-[16px] leading-none">
            close
          </span>
        </button>
      )}
    </div>
  );
}

export default function AdminFeedbackHost({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const toasts = useAdminToasts();
  const routing = useRouteTransitioning();
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const t = setTimeout(() => endRouteTransition(), 0);
    return () => clearTimeout(t);
  }, [pathname]);

  useEffect(() => {
    const bar = barRef.current;
    if (!bar || !routing) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const tween = gsap.fromTo(
      bar,
      { scaleX: 0.08, opacity: 1 },
      { scaleX: 0.85, duration: 1.1, ease: "power2.out" }
    );
    return () => {
      tween.kill();
    };
  }, [routing]);

  return (
    <>
      {routing && (
        <div
          aria-hidden="true"
          className="fixed top-0 left-0 right-0 z-[90] h-[2.5px] bg-earthy-teak/10 pointer-events-none overflow-hidden"
        >
          <div
            ref={barRef}
            className="h-full w-full origin-left bg-gradient-to-r from-sunset-terracotta via-marigold-dusk to-sunset-terracotta"
          />
        </div>
      )}

      {children}

      {toasts.length > 0 && (
        <div className="fixed bottom-5 right-4 left-4 sm:left-auto sm:w-[360px] z-[80] flex flex-col gap-2 pointer-events-none">
          {toasts.map((item) => (
            <ToastCard key={item.id} item={item} />
          ))}
        </div>
      )}
    </>
  );
}
