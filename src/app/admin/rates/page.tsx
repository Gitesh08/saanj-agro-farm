import { INITIAL_DB } from "@/lib/store";
import RatesGalleryClient from "@/components/admin/RatesGalleryClient";

export default function AdminRatesPage() {
  const db = INITIAL_DB;

  return (
    <RatesGalleryClient
      initialGallerySlots={db.gallerySlots}
    />
  );
}
