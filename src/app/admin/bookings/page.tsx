import { INITIAL_DB } from "@/lib/store";
import BookingsClient from "@/components/admin/BookingsClient";

export default function AdminBookingsPage() {
  return (
    <BookingsClient
      initialBookings={INITIAL_DB.bookings}
      cottages={INITIAL_DB.cottages}
      packages={INITIAL_DB.packages}
    />
  );
}
