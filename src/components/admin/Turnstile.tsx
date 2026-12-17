"use client";

import { useEffect, useRef } from "react";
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
      reject(new Error("Couldn't load the security check."));
    };
    document.head.appendChild(s);
  });
  return loading;
}

interface TurnstileProps {
  /** Called with a fresh token, or "" when it expires or fails. */
  onToken: (token: string) => void;
  /** Change this number to get a new token (each token works once). */
  resetKey?: number;
}

/** Cloudflare's bot check. Renders nothing when no site key is configured. */
export default function Turnstile({ onToken, resetKey = 0 }: TurnstileProps) {
  const box = useRef<HTMLDivElement>(null);
  const tokenCb = useRef(onToken);
  useEffect(() => {
    tokenCb.current = onToken;
  });

  useEffect(() => {
    if (!TURNSTILE_SITE_KEY || !box.current) return;
    let id = "";
    let gone = false;
    loadScript()
      .then(() => {
        if (gone || !box.current || !window.turnstile) return;
        id = window.turnstile.render(box.current, {
          sitekey: TURNSTILE_SITE_KEY,
          theme: "light",
          // The widget needs 300px; very narrow phones get the compact (square) version.
          size: box.current.clientWidth >= 300 ? "flexible" : "compact",
          callback: (t: string) => tokenCb.current(t),
          "expired-callback": () => tokenCb.current(""),
          "error-callback": () => tokenCb.current(""),
        });
      })
      .catch(() => tokenCb.current(""));
    return () => {
      gone = true;
      if (id) window.turnstile?.remove(id);
    };
  }, [resetKey]);

  if (!TURNSTILE_SITE_KEY) return null;
  return <div ref={box} className="min-h-[65px] w-full" />;
}
