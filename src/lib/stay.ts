/**
 * The one place that decides who is here, who is leaving, which rooms are taken and what needs the
 * owner's attention. Plain functions, so every admin screen gives the same answer.
 *
 * Dates are the resort's own calendar days (YYYY-MM-DD) and times are HH:MM.
 */
import type { Booking } from "./types";

export function localISO(ms: number): string {
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function addDays(iso: string, days: number): string {
  const d = new Date(`${iso}T12:00:00`);
  d.setDate(d.getDate() + days);
  return localISO(d.getTime());
}

const at = (date: string, time: string) => new Date(`${date}T${time}:00`).getTime();

export const isDayVisit = (b: Booking) => b.packageId === "day" || b.nights === 0 || b.checkOut <= b.checkIn;
export const guestCount = (b: Booking) => b.adults + b.children;
export const isHere = (b: Booking) => b.status === "Checked-In";
/** Booked, but neither arrived nor cancelled. */
export const isExpected = (b: Booking) => !isHere(b) && b.status !== "Checked-Out" && b.status !== "Void";

/** The day the guest leaves. */
export const leaveDate = (b: Booking) => (isDayVisit(b) ? b.checkIn : b.checkOut);
export const arrivalTime = (b: Booking) => b.checkInTime || (isDayVisit(b) ? "09:00" : "13:00");
export const leaveTime = (b: Booking) => b.checkOutTime || (isDayVisit(b) ? "18:00" : "11:00");
const arrivesAt = (b: Booking) => at(b.checkIn, arrivalTime(b));
const leavesAt = (b: Booking) => at(leaveDate(b), leaveTime(b));

/** From the arrival day until the stay is over. After that the notifications ask if they came. */
export const canCheckIn = (b: Booking, today: string) => isExpected(b) && b.checkIn <= today && today <= leaveDate(b);
export const isOverdue = (b: Booking, now: number) => isHere(b) && now > leavesAt(b);

/* ---------- rooms ---------- */

const ALL = "all";
function roomsOf(b: Booking): string[] {
  if (b.packageId === "buyout" || b.cottageId === "buyout") return [ALL];
  if (b.cottageIds?.length) return b.cottageIds;
  return b.cottageId && b.cottageId !== "no-room" ? [b.cottageId] : [];
}

export function usesRoom(b: Booking, roomId: string) {
  const rooms = roomsOf(b);
  return rooms.includes(ALL) || rooms.includes(roomId);
}

export function sharesRoom(a: Booking, b: Booking) {
  const [x, y] = [roomsOf(a), roomsOf(b)];
  if (!x.length || !y.length) return false;
  return x.includes(ALL) || y.includes(ALL) || x.some((id) => y.includes(id));
}

/**
 * First day the room is free again. A guest who should have left on an earlier day but is still
 * checked in keeps the room through today. On the checkout day itself it can be booked again.
 */
export function freeFrom(b: Booking, today: string) {
  if (isHere(b) && today > leaveDate(b)) return addDays(today, 1);
  return isDayVisit(b) ? addDays(b.checkIn, 1) : b.checkOut;
}

/** Does this booking hold its room on the night of `date`? */
function holds(b: Booking, date: string, today: string) {
  if (b.status === "Void") return false;
  if (b.status === "Checked-Out" && date >= today) return false;
  return b.checkIn <= date && date < freeFrom(b, today);
}

export type RoomState = "free" | "expected" | "booked" | "here" | "leaving" | "overdue";
export const ROOM_LABEL: Record<RoomState, string> = {
  free: "Free",
  expected: "Arriving",
  booked: "Booked",
  here: "Guest in",
  leaving: "Leaving",
  overdue: "Late checkout",
};

/** What to show for one room on one day: the guest in it now, then whoever is booked next. */
export function roomOn(bookings: Booking[], roomId: string, date: string, now: number) {
  const today = localISO(now);
  const inRoom = bookings.filter((b) => usesRoom(b, roomId));
  const here = date === today ? inRoom.find((b) => isHere(b) && b.checkIn <= today) : undefined;
  const held = inRoom.find((b) => b !== here && holds(b, date, today));
  if (here) {
    const state: RoomState = isOverdue(here, now) ? "overdue" : leaveDate(here) === today ? "leaving" : "here";
    return { state, booking: here, next: held };
  }
  if (held) return { state: (held.checkIn === date && isExpected(held) ? "expected" : "booked") as RoomState, booking: held };
  return { state: "free" as RoomState };
}

/* ---------- one day's list ---------- */

export type DayGroup = "leaving" | "arriving" | "staying" | "done";

/** Where a booking belongs in the list for `date`, or null if it has nothing to do with that day. */
export function groupOn(b: Booking, date: string, today: string): DayGroup | null {
  const last = leaveDate(b);
  const closed = b.status === "Void" || b.status === "Checked-Out";
  if (isHere(b) && date === today && b.checkIn <= today) return last <= today ? "leaving" : "staying";
  if (date === today && b.checkedOutAt && localISO(Date.parse(b.checkedOutAt)) === today) return "done";
  if (date < b.checkIn || date > last) return null;
  if (closed) return "done";
  // Booked to leave today but never checked in: the notifications ask about it.
  if (date === today && !isDayVisit(b) && last === today) return null;
  if (date === b.checkIn) return "arriving";
  if (date === today) return "arriving"; // expected on an earlier day, still not here
  return date === last ? "leaving" : "staying";
}

/** Guests to cook for on `date`. */
export const eatsOn = (b: Booking, date: string, today: string) =>
  b.status !== "Void" && b.checkIn <= date && date < freeFrom(b, today);

/* ---------- things the owner may have missed ---------- */

export type AlertKind = "late-checkout" | "late-arrival" | "unpaid" | "no-record";
export interface StayAlert {
  key: string;
  kind: AlertKind;
  booking: Booking;
  /** When it should have happened. */
  since: number;
}

const ORDER: AlertKind[] = ["late-checkout", "late-arrival", "unpaid", "no-record"];
/** Guests are often a little late; ask only after an hour. */
const ARRIVAL_GRACE_MS = 60 * 60 * 1000;

export function stayAlerts(bookings: Booking[], now: number): StayAlert[] {
  const out: StayAlert[] = [];
  for (const booking of bookings) {
    const add = (kind: AlertKind, since: number) => out.push({ key: `${kind}-${booking.id}`, kind, booking, since });
    if (isOverdue(booking, now)) add("late-checkout", leavesAt(booking));
    else if (booking.status === "Checked-Out" && booking.balanceAmount > 0) {
      add("unpaid", booking.checkedOutAt ? Date.parse(booking.checkedOutAt) : leavesAt(booking));
    } else if (isExpected(booking)) {
      if (now > leavesAt(booking)) add("no-record", leavesAt(booking));
      else if (now > arrivesAt(booking) + ARRIVAL_GRACE_MS) add("late-arrival", arrivesAt(booking));
    }
  }
  return out.sort((a, b) => ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind) || a.since - b.since);
}

/* ---------- words ---------- */

export function clock(time: string) {
  const [h, m] = time.split(":").map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h >= 12 ? "PM" : "AM"}`;
}

export const shortDate = (iso: string) =>
  new Date(`${iso}T12:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short" });

export function howLong(ms: number) {
  const min = Math.max(1, Math.floor(ms / 60_000));
  if (min < 60) return `${min} min`;
  const hours = Math.floor(min / 60);
  if (hours < 24) return `${hours} h`;
  const days = Math.floor(hours / 24);
  return `${days} day${days === 1 ? "" : "s"}`;
}

export const rupees = (n: number) => `₹${n.toLocaleString("en-IN")}`;
