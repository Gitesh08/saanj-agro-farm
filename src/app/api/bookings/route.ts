import { NextResponse } from "next/server";
import { addBooking, readDb } from "@/lib/store";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const filter = searchParams.get("filter") ?? "all";
  const query = (searchParams.get("q") ?? "").trim().toLowerCase();
  const cottageId = searchParams.get("cottage") ?? "all";

  const db = readDb();
  let bookings = db.bookings;

  if (filter === "checked-in") {
    bookings = bookings.filter((b) => b.status === "Checked-In");
  } else if (filter === "upcoming") {
    bookings = bookings.filter(
      (b) => b.status === "Confirmed" || b.status === "Pending"
    );
  } else if (filter === "day-picnic") {
    bookings = bookings.filter((b) => b.packageId === "day");
  } else if (filter === "buyouts") {
    bookings = bookings.filter((b) => b.packageId === "buyout");
  }

  if (cottageId !== "all") {
    bookings = bookings.filter((b) => b.cottageId === cottageId);
  }

  if (query) {
    bookings = bookings.filter(
      (b) =>
        b.guestName.toLowerCase().includes(query) ||
        b.phone.toLowerCase().includes(query) ||
        b.ref.toLowerCase().includes(query) ||
        b.cottageName.toLowerCase().includes(query)
    );
  }

  return NextResponse.json({
    bookings,
    totalCount: db.bookings.length,
    cottages: db.cottages,
  });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const totalAmount = Number(body.totalAmount ?? 0);
    const paidAmount = Number(body.paidAmount ?? 0);
    const balanceAmount = Math.max(0, totalAmount - paidAmount);

    const created = addBooking({
      source: body.source || "Website Direct",
      guestName: body.guestName || "Guest",
      phone: body.phone || "+91 98000 00000",
      email: body.email || "",
      city: body.city || "Maharashtra",
      packageId: body.packageId || "overnight",
      packageName: body.packageName || "Overnight Farm Stay",
      cottageId: body.cottageId || (Array.isArray(body.cottageIds) && body.cottageIds[0]) || "cot-04",
      cottageIds: Array.isArray(body.cottageIds) ? body.cottageIds : [body.cottageId || "cot-04"],
      cottageName: body.cottageName || "Cottage 04 (Mango Grove)",
      isAC: body.isAC !== false,
      checkIn: body.checkIn || new Date().toISOString().slice(0, 10),
      checkOut: body.checkOut || new Date().toISOString().slice(0, 10),
      nights: Number(body.nights ?? 1),
      adults: Number(body.adults ?? 2),
      children: Number(body.children ?? 0),
      mealPlan: body.mealPlan === "veg" ? "veg" : "mixed",
      vegCount: body.vegCount !== undefined ? Number(body.vegCount) : undefined,
      nonVegCount: body.nonVegCount !== undefined ? Number(body.nonVegCount) : undefined,
      mealLabel:
        body.mealLabel ||
        (body.mealPlan === "veg" ? "Pure Veg Chulha" : "Veg + Chicken Chulha"),
      dietaryNotes: body.dietaryNotes || "",
      totalAmount,
      paidAmount,
      balanceAmount,
      paymentMethod: body.paymentMethod || "UPI / Direct",
      paymentRef: body.paymentRef || `SJ-${Math.floor(100000 + Math.random() * 900000)}`,
      status:
        body.status ||
        (balanceAmount === 0 ? "Confirmed" : "Due Today"),
      idVerified: Boolean(body.idVerified),
      idType: body.idType || "Aadhaar Card",
      idNumber: body.idNumber || "",
      idFrontUrl: body.idFrontUrl,
      idBackUrl: body.idBackUrl,
    });

    return NextResponse.json({ ok: true, booking: created }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: "Failed to create booking", detail: String(err) },
      { status: 400 }
    );
  }
}
