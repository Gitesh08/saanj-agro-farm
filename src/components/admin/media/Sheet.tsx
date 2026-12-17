"use client";

import { useEffect } from "react";
import SafariBarTint from "../SafariBarTint";

interface SheetProps {
  title: string;
  subtitle?: string;
  onClose: () => void;
  /** Blocks closing while an upload is running. */
  locked?: boolean;
  wide?: boolean;
  footer?: React.ReactNode;
  children: React.ReactNode;
}

/** Bottom sheet on phones, centred dialog from the sm breakpoint up. */
export default function Sheet({
  title,
  subtitle,
  onClose,
  locked,
  wide,
  footer,
  children,
}: SheetProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !locked && onClose();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose, locked]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-starlit-banyan-night/60 sm:p-6"
      onClick={() => !locked && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        className={`w-full ${
          wide ? "sm:max-w-4xl" : "sm:max-w-xl"
        } max-h-[92dvh] flex flex-col bg-warm-khadi-ivory rounded-t-2xl sm:rounded-2xl shadow-2xl font-admin text-roasted-tamarind overflow-hidden`}
      >
        <div className="sm:hidden flex justify-center pt-2.5">
          <span className="h-1 w-10 rounded-full bg-earthy-teak/25" />
        </div>
        <div className="flex items-start justify-between gap-4 px-5 sm:px-6 pt-4 sm:pt-6 pb-4">
          <div className="min-w-0">
            <h3 className="font-editorial text-[24px] sm:text-[26px] leading-tight font-normal truncate">
              {title}
            </h3>
            {subtitle && <p className="text-[13px] text-earthy-teak mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={locked}
            aria-label="Close"
            className="inline-flex items-center justify-center w-9 h-9 -mr-1.5 rounded-full text-earthy-teak hover:text-roasted-tamarind hover:bg-sandstone-courtyard transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
          >
            <span className="material-symbols-outlined text-[20px] leading-none">close</span>
          </button>
        </div>
        <div
          className={`flex-1 overflow-y-auto px-5 sm:px-6 ${
            footer ? "pb-5" : "pb-[max(1.25rem,env(safe-area-inset-bottom))]"
          }`}
        >
          {children}
        </div>
        {footer && (
          <div className="px-5 sm:px-6 py-4 bg-sandstone-courtyard/70 pb-[max(1rem,env(safe-area-inset-bottom))]">
            {footer}
          </div>
        )}
      </div>
      {/* Footer colour: sandstone at 70% over ivory. */}
      <SafariBarTint color={footer ? "#F0E8DB" : "#F7F2EA"} />
    </div>
  );
}
