import { INITIAL_DB } from "@/lib/store";
import DashboardClient from "@/components/admin/DashboardClient";

export default function AdminPage() {
  return (
    <DashboardClient
      initialBookings={INITIAL_DB.bookings}
      cottages={INITIAL_DB.cottages}
      packages={INITIAL_DB.packages}
    />
  );
}
