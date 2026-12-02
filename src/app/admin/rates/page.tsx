import { INITIAL_DB } from "@/lib/store";
import RatesGalleryClient from "@/components/admin/RatesGalleryClient";

export default function AdminRatesPage() {
  const db = INITIAL_DB;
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
