import { INITIAL_DB } from "@/lib/store";
import GalleryPageClient from "@/components/public/GalleryPageClient";

export default function GalleryPage() {
  return <GalleryPageClient initialSlots={INITIAL_DB.gallerySlots} />;
}
