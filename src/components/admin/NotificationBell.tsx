"use client";

import { useEffect, useRef, useState } from "react";
import {
  clock,
  howLong,
  leaveDate,
  leaveTime,
  arrivalTime,
  localISO,
  rupees,
  shortDate,
  stayAlerts,
  type StayAlert,
} from "@/lib/stay";
import type { Booking } from "@/lib/types";
import type { StayActions } from "./useStayActions";

const ICON: Record<StayAlert["kind"], string> = {
  "late-checkout": "logout",
  "late-arrival": "schedule",
  unpaid: "payments",
  "no-record": "help",
};

function describe({ kind, booking: b, since }: StayAlert, now: number) {
  const late = howLong(now - since);
  const day = (iso: string) => (iso === localISO(now) ? "" : `${shortDate(iso)}, `);
  switch (kind) {
    case "late-checkout":
      return {
        title: `${b.guestName} hasn't been checked out`,
        detail: `Due ${day(leaveDate(b))}${clock(leaveTime(b))} · ${late} late`,
      };
    case "late-arrival":
      return {
        title: `${b.guestName} hasn't been checked in`,
        detail: `Expected ${day(b.checkIn)}${clock(arrivalTime(b))} · ${late} ago`,
      };
    case "unpaid":
      return { title: `${b.guestName} left with ${rupees(b.balanceAmount)} due`, detail: `Checked out ${late} ago` };
    case "no-record":
      return {
        title: `Did ${b.guestName} come?`,
        detail: `Booked for ${shortDate(b.checkIn)}, never checked in`,
      };
  }
}

const solid =
  "h-10 px-3.5 rounded-lg bg-starlit-banyan-night text-white text-[13px] font-semibold cursor-pointer hover:bg-roasted-tamarind transition-colors disabled:opacity-60";
const quiet =
  "h-10 px-3 rounded-lg border border-earthy-teak/25 bg-white text-[13px] font-semibold cursor-pointer hover:bg-sandstone-courtyard transition-colors disabled:opacity-60";

/** Bell in the top bar: everything the owner may have forgotten to mark, each fixable right there. */
export default function NotificationBell({
  bookings,
  now,
  actions,
  onOpenBooking,
}: {
  bookings: Booking[];
  now: number;
  actions: StayActions;
  onOpenBooking: (b: Booking) => void;
}) {
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const alerts = stayAlerts(bookings, now);
  const urgent = alerts.some((a) => a.kind === "late-checkout");

  useEffect(() => {
    if (!open) return;
    panelRef.current?.focus();
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!panelRef.current?.contains(t) && !buttonRef.current?.contains(t)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      buttonRef.current?.focus();
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function row(alert: StayAlert) {
    const b = alert.booking;
    const busy = actions.busyId === b.id;
    const { title, detail } = describe(alert, now);
    // Sheets and the booking form open over the page, so the popup steps aside first.
    const leave = (fn: () => void) => () => {
      setOpen(false);
      fn();
    };
    const checkOut = b.balanceAmount > 0 ? leave(() => actions.checkOut(b)) : () => actions.checkOut(b);
    return (
      <li key={alert.key} className="px-4 py-3.5">
        <div className="flex gap-3">
          <span
            aria-hidden
            className={`material-symbols-outlined text-[20px] leading-none mt-0.5 ${
              alert.kind === "late-checkout" ? "text-error" : "text-earthy-teak"
            }`}
          >
            {ICON[alert.kind]}
          </span>
          <div className="min-w-0 flex-1">
            <button
              type="button"
              onClick={leave(() => onOpenBooking(b))}
              className="block w-full text-left cursor-pointer hover:underline underline-offset-2"
            >
              <span className="block text-[14px] font-semibold leading-snug break-words">{title}</span>
            </button>
            <p className="text-[12.5px] text-earthy-teak mt-0.5">
              {b.cottageName} · {detail}
            </p>
            <div className="mt-2.5 flex flex-wrap items-center gap-2">
              {alert.kind === "late-checkout" && (
                <>
                  <button type="button" disabled={busy} onClick={checkOut} className={solid}>Check out</button>
                  <button type="button" disabled={busy} onClick={leave(() => onOpenBooking(b))} className={quiet}>
                    Staying longer
                  </button>
                </>
              )}
              {alert.kind === "late-arrival" && (
                <>
                  <button type="button" disabled={busy} onClick={() => actions.checkIn(b)} className={solid}>Check in</button>
                  <button type="button" disabled={busy} onClick={() => actions.didNotCome(b)} className={quiet}>Didn&apos;t come</button>
                </>
              )}
              {alert.kind === "unpaid" && (
                <button type="button" disabled={busy} onClick={() => actions.collect(b)} className={solid}>
                  Collected {rupees(b.balanceAmount)}
                </button>
              )}
              {alert.kind === "no-record" && (
                <>
                  <button type="button" disabled={busy} onClick={checkOut} className={solid}>Yes, they stayed</button>
                  <button type="button" disabled={busy} onClick={() => actions.didNotCome(b)} className={quiet}>Didn&apos;t come</button>
                </>
              )}
              {alert.kind !== "no-record" && b.phone.replace(/\D/g, "").length >= 10 && (
                <a
                  href={`tel:${b.phone.replace(/[^\d+]/g, "")}`}
                  aria-label={`Call ${b.guestName}`}
                  className={`${quiet} inline-flex items-center`}
                >
                  <span className="material-symbols-outlined text-[18px] leading-none">call</span>
                </a>
              )}
            </div>
          </div>
        </div>
      </li>
    );
  }

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={alerts.length ? `Notifications, ${alerts.length} to check` : "Notifications"}
        title="Notifications"
        className="relative inline-flex items-center justify-center w-9 h-9 rounded-lg border border-earthy-teak/20 text-earthy-teak hover:text-roasted-tamarind hover:bg-sandstone-courtyard/60 cursor-pointer transition-colors"
      >
        <span className="material-symbols-outlined text-[20px] leading-none">notifications</span>
        {alerts.length > 0 && (
          <span
            className={`absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full text-white text-[11px] font-bold leading-[18px] text-center tabular-nums ${
              urgent ? "bg-error" : "bg-starlit-banyan-night"
            }`}
          >
            {alerts.length > 9 ? "9+" : alerts.length}
          </span>
        )}
      </button>

      {open && (
        // Placed against the sticky header, so it lines up with the screen edges on phones.
        <div
          ref={panelRef}
          role="dialog"
          aria-label="Notifications"
          tabIndex={-1}
          className="absolute top-full mt-2 left-3 right-3 sm:left-auto sm:right-6 lg:right-8 sm:w-[400px] max-h-[min(70dvh,560px)] flex flex-col rounded-2xl bg-warm-khadi-ivory border border-earthy-teak/20 shadow-xl outline-none overflow-hidden"
        >
          <div className="px-4 pt-3.5 pb-3 border-b border-earthy-teak/15 flex items-baseline justify-between gap-3">
            <h2 className="text-[15px] font-semibold">To check</h2>
            {alerts.length > 0 && <span className="text-[12.5px] text-earthy-teak">{alerts.length} open</span>}
          </div>
          {alerts.length ? (
            <ul className="overflow-y-auto overscroll-contain divide-y divide-earthy-teak/12">{alerts.map(row)}</ul>
          ) : (
            <div className="px-4 py-8 text-center">
              <p className="text-[14px] font-semibold">Nothing to check</p>
              <p className="text-[13px] text-earthy-teak mt-1">
                Late checkouts, missed check-ins and unpaid balances show up here.
              </p>
            </div>
          )}
        </div>
      )}
    </>
  );
}
