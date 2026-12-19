"use client";

import { useState } from "react";
import { adminToast } from "@/lib/adminToast";
import { currentBookings, saveBooking } from "@/lib/liveData";
import { canCheckIn, guestCount, isHere, rupees, sharesRoom } from "@/lib/stay";
import type { Booking } from "@/lib/types";
import Sheet from "./media/Sheet";

/**
 * Check in, check out, collect money and "didn't come", the same everywhere in the admin.
 * Each is one tap with Undo; checking out only asks a question when money is still due.
 * Render `dialog` once on the screen that uses the hook.
 */
export function useStayActions() {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [settling, setSettling] = useState<Booking | null>(null);

  async function save(b: Booking, patch: Partial<Booking>, title: string, detail: string) {
    setBusyId(b.id);
    try {
      await saveBooking(b.id, patch);
      adminToast.success(title, detail, {
        label: "Undo",
        run: async () => {
          try {
            await saveBooking(b.id, { status: b.status, paidAmount: b.paidAmount });
            adminToast.info("Undone", `${b.guestName} is back to ${b.status}.`);
          } catch (err) {
            adminToast.error("Couldn't undo", err instanceof Error ? err.message : "Try again in a moment.");
          }
        },
      });
    } catch (err) {
      adminToast.error("Couldn't save", err instanceof Error ? err.message : "Try again in a moment.");
    } finally {
      setBusyId(null);
    }
  }

  const people = (b: Booking) => `${guestCount(b)} ${guestCount(b) === 1 ? "guest" : "guests"}`;

  function checkIn(b: Booking) {
    const inRoom = currentBookings().find((o) => o.id !== b.id && isHere(o) && sharesRoom(o, b));
    if (inRoom) {
      adminToast.error(
        `${inRoom.guestName} is still in ${inRoom.cottageName}`,
        `Check ${inRoom.guestName} out first, or change the room for ${b.guestName}.`
      );
      return;
    }
    return save(b, { status: "Checked-In" }, `${b.guestName} checked in`, `${b.cottageName} · ${people(b)}`);
  }

  const finishCheckOut = (b: Booking, paid: boolean) =>
    save(
      b,
      { status: "Checked-Out", ...(paid ? { paidAmount: b.totalAmount } : {}) },
      `${b.guestName} checked out`,
      paid
        ? `${rupees(b.balanceAmount)} collected`
        : b.balanceAmount > 0
        ? `${rupees(b.balanceAmount)} still to collect`
        : b.cottageName
    );

  function checkOut(b: Booking) {
    if (b.balanceAmount > 0) setSettling(b);
    else return finishCheckOut(b, false);
  }

  const collect = (b: Booking) =>
    save(
      b,
      {
        paidAmount: b.totalAmount,
        // Paying doesn't mean arriving: only the "money due" statuses change.
        ...(b.status === "Due Today" || b.status === "Pending" ? { status: "Confirmed" as const } : {}),
      },
      `Collected ${rupees(b.balanceAmount)}`,
      `${b.guestName} (${b.ref}) is fully paid`
    );

  const didNotCome = (b: Booking) =>
    save(b, { status: "Void" }, `${b.guestName} marked as didn't come`, "The room is free again.");

  const dialog = settling && (
    <Sheet
      title={`Check out ${settling.guestName}`}
      subtitle={settling.cottageName}
      onClose={() => setSettling(null)}
    >
      <p className="text-[15px]">
        <strong className="tabular-nums">{rupees(settling.balanceAmount)}</strong> of{" "}
        {rupees(settling.totalAmount)} is still due. Did you collect it?
      </p>
      <div className="mt-5 grid gap-2.5">
        <button
          type="button"
          autoFocus
          onClick={() => {
            finishCheckOut(settling, true);
            setSettling(null);
          }}
          className="min-h-12 px-4 rounded-xl bg-paddy-olive text-white text-[14px] font-semibold cursor-pointer hover:bg-tertiary transition-colors"
        >
          Yes, collected {rupees(settling.balanceAmount)}. Check out
        </button>
        <button
          type="button"
          onClick={() => {
            finishCheckOut(settling, false);
            setSettling(null);
          }}
          className="min-h-12 px-4 rounded-xl border border-earthy-teak/25 bg-white text-[14px] font-semibold cursor-pointer hover:bg-sandstone-courtyard transition-colors"
        >
          Not yet. Check out and remind me
        </button>
      </div>
    </Sheet>
  );

  return { busyId, checkIn, checkOut, collect, didNotCome, dialog };
}

export type StayActions = ReturnType<typeof useStayActions>;

/** The one next step for a booking: check in, check out, or nothing. */
export function StayButton({
  booking,
  today,
  actions,
  compact = false,
  className = "",
}: {
  booking: Booking;
  today: string;
  actions: StayActions;
  /** For table rows. */
  compact?: boolean;
  className?: string;
}) {
  const here = isHere(booking);
  if (!here && !canCheckIn(booking, today)) return null;
  const busy = actions.busyId === booking.id;
  return (
    <button
      type="button"
      disabled={busy}
      onClick={(e) => {
        e.stopPropagation();
        if (here) actions.checkOut(booking);
        else actions.checkIn(booking);
      }}
      className={`inline-flex items-center justify-center rounded-lg font-semibold text-white whitespace-nowrap cursor-pointer transition-colors disabled:opacity-60 ${
        compact ? "h-9 gap-1 px-2.5 text-[12px]" : "h-10 gap-1.5 px-3.5 text-[13px]"
      } ${
        here ? "bg-starlit-banyan-night hover:bg-roasted-tamarind" : "bg-paddy-olive hover:bg-tertiary"
      } ${className}`}
    >
      <span className={`material-symbols-outlined text-[18px] leading-none ${busy ? "animate-spin" : ""}`}>
        {busy ? "progress_activity" : here ? "logout" : "login"}
      </span>
      {here ? "Check out" : "Check in"}
    </button>
  );
}
