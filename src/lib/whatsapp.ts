import type { Booking } from "./types";

export function formatWhatsAppPhone(rawPhone: string): string {
  const digits = rawPhone.replace(/\D/g, "");
  if (digits.length === 10) return `91${digits}`;
  return digits;
}

export function buildBookingReminderUrl(booking: Booking): string {
  const phone = formatWhatsAppPhone(booking.phone);
  const pax = `${booking.adults} Adult${booking.adults > 1 ? "s" : ""}${
    booking.children > 0
      ? ` + ${booking.children} Child${booking.children > 1 ? "ren" : ""}`
      : ""
  }`;

  const balanceLine =
    booking.balanceAmount > 0
      ? `Balance Due at Check-in: Rs. ${booking.balanceAmount.toLocaleString("en-IN")}`
      : `Payment Status: Paid in Full (Rs. ${booking.totalAmount.toLocaleString("en-IN")})`;

  const message = [
    `Namaste ${booking.guestName}!`,
    `Reminder for your stay at *Saanj Agro Tourism Resort* (Nandgaon, Palghar).`,
    ``,
    `Booking Ref: *${booking.ref}*`,
    `Stay: ${booking.cottageName} (${booking.packageName})`,
    `Dates: ${booking.checkIn}${booking.nights > 0 ? ` to ${booking.checkOut}` : " (Day Visit)"}`,
    `Guests: ${pax}`,
    `Meal Plan: ${booking.mealLabel}`,
    balanceLine,
    ``,
    `Check-in starts at 1:00 PM. Call/WhatsApp us if you need landmark directions!`,
  ].join("\n");

  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}
