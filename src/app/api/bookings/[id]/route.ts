import { NextResponse } from "next/server";
import { readDb, updateBooking, writeDb } from "@/lib/store";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await request.json();
    const updated = updateBooking(id, body);
    if (!updated) {
      return NextResponse.json({ error: "Booking not found" }, { status: 404 });
    }
    return NextResponse.json({ ok: true, booking: updated });
  } catch (err) {
    return NextResponse.json(
      { error: "Failed to update booking", detail: String(err) },
      { status: 400 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const db = readDb();
  const next = db.bookings.filter((b) => b.id !== id);
  if (next.length === db.bookings.length) {
    return NextResponse.json({ error: "Booking not found" }, { status: 404 });
  }
  db.bookings = next;
  writeDb(db);
  return NextResponse.json({ ok: true });
}
