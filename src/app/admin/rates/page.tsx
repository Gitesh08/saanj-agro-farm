import { requireAdminAuth } from "@/lib/auth";
import { readDb } from "@/lib/store";
import RatesGalleryClient from "@/components/admin/RatesGalleryClient";

export const dynamic = "force-dynamic";

export default async function AdminRatesPage() {
  await requireAdminAuth();
  const db = readDb();
  const liveGuestsCount = db.bookings
    .filter((b) => b.status !== "Checked-Out")
    .reduce((s, b) => s + b.adults + b.children, 0);

  return (
    <RatesGalleryClient
      initialPackages={db.packages}
      initialGallerySlots={db.gallerySlots}
      initialAutoSync={db.autoSync}
      liveGuestsCount={liveGuestsCount}
    />
  );
}
