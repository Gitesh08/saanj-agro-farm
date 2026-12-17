import type { Metadata } from "next";
import NotFoundExperience from "@/components/public/NotFoundExperience";

export const metadata: Metadata = {
  title: "404 · Page Not Found | Saanj Agro Tourism Resort",
  description:
    "This page wasn't found. Returning you to the Saanj Agro Tourism Resort home courtyard.",
  robots: { index: false, follow: false },
};

export default function NotFound() {
  return <NotFoundExperience />;
}
