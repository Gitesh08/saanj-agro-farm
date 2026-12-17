import { INITIAL_DB } from "@/lib/store";
import { pageMetadata } from "@/lib/site";
import PublicHomeClient from "@/components/public/PublicHomeClient";

export const metadata = pageMetadata({
  title: "Saanj Agro Tourism Resort | Palghar, Maharashtra",
  path: "/",
});

export default function HomePage() {
  return (
    <PublicHomeClient
      packages={INITIAL_DB.packages}
      gallerySlots={INITIAL_DB.gallerySlots}
    />
  );
}
