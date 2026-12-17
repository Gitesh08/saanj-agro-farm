import type { Viewport } from "next";
import AdminFeedbackHost from "@/components/admin/AdminFeedbackHost";

// Edge to edge on iPhone, so the sheets' footers can pad themselves clear of the home bar with
// env(safe-area-inset-bottom), and Safari's toolbar can take its colour from them.
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#F7F2EA",
};

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AdminFeedbackHost>{children}</AdminFeedbackHost>;
}
