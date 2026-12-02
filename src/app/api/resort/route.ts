import { NextResponse } from "next/server";
import { readDb, updatePackagesAndGallery, writeDb } from "@/lib/store";

export async function GET() {
  const db = readDb();
  return NextResponse.json({
    autoSync: db.autoSync,
    lastSyncedAt: db.lastSyncedAt,
    packages: db.packages,
    gallerySlots: db.gallerySlots,
    cottages: db.cottages,
    kitchen: db.kitchen,
  });
}

export async function PATCH(request: Request) {
  try {
    const body = await request.json();
    if (body.kitchen) {
      const db = readDb();
      db.kitchen = { ...db.kitchen, ...body.kitchen };
      writeDb(db);
      return NextResponse.json({ ok: true, kitchen: db.kitchen });
    }
    const updated = updatePackagesAndGallery({
      packages: body.packages,
      gallerySlots: body.gallerySlots,
      autoSync: body.autoSync,
    });
    return NextResponse.json({
      ok: true,
      autoSync: updated.autoSync,
      lastSyncedAt: updated.lastSyncedAt,
      packages: updated.packages,
      gallerySlots: updated.gallerySlots,
    });
  } catch (err) {
    return NextResponse.json(
      { error: "Failed to update resort configuration", detail: String(err) },
      { status: 400 }
    );
  }
}
