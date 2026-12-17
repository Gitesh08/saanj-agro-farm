"use client";

import { useEffect, useRef, useState } from "react";
import { TURNSTILE_SITE_KEY } from "@/lib/adminApi";

declare global {
  interface Window {
    turnstile?: {
      render: (el: HTMLElement, opts: Record<string, unknown>) => string;
      remove: (id: string) => void;
      reset: (id: string) => void;
    };
  }
}

const SCRIPT_SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
let loading: Promise<void> | null = null;

function loadScript() {
  if (window.turnstile) return Promise.resolve();
  loading ??= new Promise<void>((resolve, reject) => {
    const s = document.createElement("script");
    s.src = SCRIPT_SRC;
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => {
      loading = null;
      s.remove();
      reject(new Error("Couldn't load the security check."));
    };
    document.head.appendChild(s);
  });
  return loading;
}

/** The full-width widget needs 300px. Narrower spaces get the 150px square one. */
type Size = "flexible" | "compact";
const sizeFor = (width: number): Size => (width >= 300 ? "flexible" : "compact");

type Status = "checking" | "click" | "done" | "error";

interface TurnstileProps {
  /** Called with a fresh token, or "" when it expires or fails. */
  onToken: (token: string) => void;
  /** Change this number to get a new token (each token works once). */
  resetKey?: number;
}

/**
 * Cloudflare's bot check. Most visitors never see Cloudflare's box: the check runs in the
 * background and our own status line says what is happening. The box only appears when
 * Cloudflare wants a click, sized to the space it has. Renders nothing without a site key.
 */
export default function Turnstile({ onToken, resetKey = 0 }: TurnstileProps) {
  const wrap = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const tokenCb = useRef(onToken);
  useEffect(() => {
    tokenCb.current = onToken;
  });

  const [size, setSize] = useState<Size | null>(null);
  const [retry, setRetry] = useState(0);
  // A status belongs to one render of the widget; a new render starts at "checking".
  const round = `${resetKey}.${retry}.${size}`;
  const [state, setState] = useState<{ round: string; status: Status }>({ round: "", status: "checking" });
  const status: Status = state.round === round ? state.status : "checking";

  // Measure the space we have, and again whenever it changes (rotating a phone, resizing).
  useEffect(() => {
    const el = wrap.current;
    if (!TURNSTILE_SITE_KEY || !el) return;
    const ro = new ResizeObserver(() => setSize(sizeFor(el.clientWidth)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (!TURNSTILE_SITE_KEY || !box.current || !size) return;
    let id = "";
    let gone = false;
    const set = (s: Status) => {
      if (!gone) setState({ round, status: s });
    };
    tokenCb.current("");
    loadScript()
      .then(() => {
        if (gone || !box.current || !window.turnstile) return;
        id = window.turnstile.render(box.current, {
          sitekey: TURNSTILE_SITE_KEY,
          theme: "light",
          size,
          appearance: "interaction-only",
          "before-interactive-callback": () => set("click"),
          "after-interactive-callback": () => set("checking"),
          callback: (t: string) => {
            set("done");
            tokenCb.current(t);
          },
          "expired-callback": () => {
            // Cloudflare fetches a fresh token by itself.
            tokenCb.current("");
            set("checking");
          },
          "error-callback": () => {
            set("error");
            tokenCb.current("");
            return true; // handled here: we show our own "Try again"
          },
          "unsupported-callback": () => set("error"),
        });
      })
      .catch(() => {
        set("error");
        tokenCb.current("");
      });
    return () => {
      gone = true;
      if (id) window.turnstile?.remove(id);
    };
  }, [round, size]);

  if (!TURNSTILE_SITE_KEY) return null;

  const icon = { checking: "progress_activity", click: "touch_app", done: "verified_user", error: "error" }[status];
  const text = {
    checking: "Checking your browser…",
    click: "Tap the box above to continue.",
    done: "Browser check passed.",
    error: "The browser check didn't finish.",
  }[status];

  return (
    <div ref={wrap} className="w-full min-w-0">
      {/* Cloudflare's box. Empty space until Cloudflare asks for a tap; centred when it's the small one. */}
      <div ref={box} className={`w-full ${size === "compact" ? "flex justify-center" : ""} ${status === "click" ? "mb-2" : ""}`} />
      <div
        role="status"
        aria-live="polite"
        className={`flex min-h-[44px] flex-wrap items-center gap-x-2.5 gap-y-1 rounded-lg px-3.5 py-2 text-[14px] leading-snug ${
          status === "error" ? "bg-error-container text-on-error-container" : "bg-warm-khadi-ivory text-roasted-tamarind"
        }`}
      >
        <span
          aria-hidden
          className={`material-symbols-outlined shrink-0 text-[20px] leading-none ${
            status === "checking" ? "animate-spin motion-reduce:animate-none" : ""
          } ${status === "done" ? "text-paddy-olive" : ""}`}
        >
          {icon}
        </span>
        <span className="min-w-0 flex-[1_1_9rem]">{text}</span>
        {status === "error" && (
          <button
            type="button"
            onClick={() => setRetry((n) => n + 1)}
            className="-my-1 ml-auto shrink-0 cursor-pointer rounded-md px-2.5 py-2 text-[13px] font-semibold underline underline-offset-2 transition-colors hover:bg-error/10 focus-visible:outline-2 focus-visible:outline-error"
          >
            Try again
          </button>
        )}
      </div>
    </div>
  );
}
