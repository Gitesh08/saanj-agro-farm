import { INITIAL_DB } from "@/lib/store";
import DashboardClient from "@/components/admin/DashboardClient";

export default function AdminPage() {
  return (
    <DashboardClient
      cottages={INITIAL_DB.cottages}
    />
  );
}
