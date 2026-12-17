import type { Booking } from "./types";

export function formatWhatsAppPhone(rawPhone: string): string {
  const digits = rawPhone.replace(/\D/g, "");
  if (digits.length === 10) return `91${digits}`;
  return digits;
}

function formatTime12h(time24?: string): string {
  if (!time24 || !time24.includes(":")) return "";
  const [hStr, mStr] = time24.split(":");
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return "";
  const ampm = h >= 12 ? "PM" : "AM";
  const hr12 = h % 12 === 0 ? 12 : h % 12;
  return `${hr12}:${String(m).padStart(2, "0")} ${ampm}`;
}

export function buildBookingReminderUrl(booking: Booking): string {
  const phone = formatWhatsAppPhone(booking.phone);
  const pax = `${booking.adults} Adult${booking.adults > 1 ? "s" : ""}${
    booking.children > 0
      ? ` + ${booking.children} Child${booking.children > 1 ? "ren" : ""}`
      : ""
  }`;

  const inTime = formatTime12h(booking.checkInTime);
  const outTime = formatTime12h(booking.checkOutTime);
  const scheduleLine =
    booking.nights > 0
      ? `Dates: ${booking.checkIn}${inTime ? ` (${inTime})` : ""} to ${
          booking.checkOut
        }${outTime ? ` (${outTime})` : ""}`
      : `Date: ${booking.checkIn} (Day Visit${
          inTime || outTime
            ? ` · ${inTime || "9:00 AM"} to ${outTime || "6:00 PM"}`
            : ""
        })`;

  const balanceLine =
    booking.balanceAmount > 0
      ? `Balance Due at Check-in: Rs. ${booking.balanceAmount.toLocaleString("en-IN")}`
      : `Payment Status: Paid in Full (Rs. ${booking.totalAmount.toLocaleString("en-IN")})`;

  const checkInHint =
    booking.nights === 0
      ? `Arrival starts at ${inTime || "9:00 AM"}.`
      : `Check-in starts at ${inTime || "1:00 PM"}.`;

  const message = [
    `Namaste ${booking.guestName}!`,
    `Reminder for your stay at *Saanj Agro Tourism Resort* (Nandgaon, Palghar).`,
    ``,
    `Booking Ref: *${booking.ref}*`,
    `Stay: ${booking.cottageName} (${booking.packageName})`,
    scheduleLine,
    `Guests: ${pax}`,
    `Meal Plan: ${booking.mealLabel}`,
    balanceLine,
    ``,
    `${checkInHint} Call/WhatsApp us if you need landmark directions!`,
  ].join("\n");

  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}
