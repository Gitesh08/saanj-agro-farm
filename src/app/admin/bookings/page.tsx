import { requireAdminAuth } from "@/lib/auth";
import { readDb } from "@/lib/store";
import BookingsClient from "@/components/admin/BookingsClient";

export const dynamic = "force-dynamic";

export default async function AdminBookingsPage({
  searchParams,
}: {
  searchParams: Promise<{ new?: string }>;
}) {
  await requireAdminAuth();
  const sp = await searchParams;
  const db = readDb();

  return (
    <BookingsClient
      initialBookings={db.bookings}
      cottages={db.cottages}
      packages={db.packages}
      openNewOnMount={sp.new === "1"}
    />
  );
}
