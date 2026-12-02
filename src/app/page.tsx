import { INITIAL_DB } from "@/lib/store";
import PublicHomeClient from "@/components/public/PublicHomeClient";

export default function HomePage() {
  return (
    <PublicHomeClient
      packages={INITIAL_DB.packages}
      gallerySlots={INITIAL_DB.gallerySlots}
    />
  );
}
