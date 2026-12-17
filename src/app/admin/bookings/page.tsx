import { INITIAL_DB } from "@/lib/store";
import BookingsClient from "@/components/admin/BookingsClient";

export default function AdminBookingsPage() {
  return (
    <BookingsClient
      cottages={INITIAL_DB.cottages}
    />
  );
}
