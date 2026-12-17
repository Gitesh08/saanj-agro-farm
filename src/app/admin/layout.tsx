import AdminFeedbackHost from "@/components/admin/AdminFeedbackHost";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AdminFeedbackHost>{children}</AdminFeedbackHost>;
}
