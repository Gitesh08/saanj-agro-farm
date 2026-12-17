import { INITIAL_DB } from "@/lib/store";
import { pageMetadata } from "@/lib/site";
import GalleryPageClient from "@/components/public/GalleryPageClient";

export const metadata = pageMetadata({
  title: "Photo Gallery | Saanj Agro Tourism Resort",
  description:
    "Photos of the cottages, pool, chulha kitchen and evenings at Saanj Agro Tourism Resort in Nandgaon, Palghar.",
  path: "/gallery",
});

export default function GalleryPage() {
  return <GalleryPageClient initialSlots={INITIAL_DB.gallerySlots} />;
}
