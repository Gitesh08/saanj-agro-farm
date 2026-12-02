import { NextResponse } from "next/server";
import { readDb } from "@/lib/store";

export async function GET() {
  const db = readDb();
  const headers = [
    "Ref",
    "Source",
    "Guest Name",
    "Phone",
    "Email",
    "City",
    "Package",
    "Cottage",
    "Check-In",
    "Check-Out",
    "Adults",
    "Children",
    "Meal Plan",
    "Total (INR)",
    "Paid (INR)",
    "Balance (INR)",
    "Status",
    "ID Verified",
  ];

  const escapeCsv = (val: unknown) => {
    const s = String(val ?? "");
    return `"${s.replace(/"/g, '""')}"`;
  };

  const rows = db.bookings.map((b) =>
    [
      b.ref,
      b.source,
      b.guestName,
      b.phone,
      b.email,
      b.city,
      b.packageName,
      b.cottageName,
      b.checkIn,
      b.checkOut,
      b.adults,
      b.children,
      b.mealLabel,
      b.totalAmount,
      b.paidAmount,
      b.balanceAmount,
      b.status,
      b.idVerified ? "Yes" : "No",
    ]
      .map(escapeCsv)
      .join(",")
  );

  const csv = [headers.join(","), ...rows].join("\n");

  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="saanj-ledger-export.csv"',
    },
  });
}
