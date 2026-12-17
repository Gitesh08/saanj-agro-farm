import type { Metadata } from "next";
import NotFoundExperience from "@/components/public/NotFoundExperience";

export const metadata: Metadata = {
  title: "Page not found",
  description:
    "This page wasn't found. Returning you to the Saanj Agro Tourism Resort home courtyard.",
  robots: { index: false, follow: false },
};

export default function NotFound() {
  return <NotFoundExperience />;
}
