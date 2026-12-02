import { readDb } from "@/lib/store";
import PublicHomeClient from "@/components/public/PublicHomeClient";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const db = readDb();

  return (
    <PublicHomeClient
      packages={db.packages}
      gallerySlots={db.gallerySlots}
    />
  );
}
