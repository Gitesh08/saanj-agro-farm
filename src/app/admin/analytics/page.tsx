import { requireAdminAuth } from "@/lib/auth";
import { readDb } from "@/lib/store";
import AdminShell from "@/components/admin/AdminShell";

export const dynamic = "force-dynamic";

export default async function AdminAnalyticsPage() {
  await requireAdminAuth();
  const db = readDb();
  const totalRevenue = db.bookings.reduce((s, b) => s + b.totalAmount, 0);
  const collected = db.bookings.reduce((s, b) => s + b.paidAmount, 0);
  const outstanding = db.bookings.reduce((s, b) => s + b.balanceAmount, 0);
  const liveGuestsCount = db.bookings
    .filter((b) => b.status !== "Checked-Out")
    .reduce((s, b) => s + b.adults + b.children, 0);

  const byPackage = db.packages.map((pkg) => {
    const items = db.bookings.filter((b) => b.packageId === pkg.id);
    return {
      name: pkg.name,
      count: items.length,
      revenue: items.reduce((s, b) => s + b.totalAmount, 0),
    };
  });

  return (
    <AdminShell
      liveGuestsCount={liveGuestsCount}
      pageTitle="Analytics & Reports"
    >
      <div className="mb-6">
        <span className="font-mono-label text-[11px] uppercase tracking-wider text-primary font-semibold">
          Financial &amp; Occupancy Telemetry
        </span>
        <h1 className="text-[28px] font-semibold text-on-surface tracking-tight mt-0.5">
          Analytics &amp; Reports
        </h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-6">
        <div className="bg-surface-container-lowest rounded-xl p-5 shadow-sm">
          <span className="font-mono-label text-[11px] uppercase text-secondary">
            Gross Booked Value
          </span>
          <div className="text-[30px] font-bold mt-1">
            ₹{totalRevenue.toLocaleString("en-IN")}
          </div>
        </div>
        <div className="bg-surface-container-lowest rounded-xl p-5 shadow-sm">
          <span className="font-mono-label text-[11px] uppercase text-emerald-800">
            Collected Advances &amp; Settled
          </span>
          <div className="text-[30px] font-bold mt-1 text-emerald-800">
            ₹{collected.toLocaleString("en-IN")}
          </div>
        </div>
        <div className="bg-surface-container-lowest rounded-xl p-5 shadow-sm">
          <span className="font-mono-label text-[11px] uppercase text-primary">
            Pending Check-in Collection
          </span>
          <div className="text-[30px] font-bold mt-1 text-primary">
            ₹{outstanding.toLocaleString("en-IN")}
          </div>
        </div>
      </div>

      <div className="bg-surface-container-lowest rounded-xl p-5 shadow-sm">
        <h2 className="text-[16px] font-semibold mb-4">
          Revenue Breakdown by Package
        </h2>
        <div className="space-y-3">
          {byPackage.map((row) => {
            const pct =
              totalRevenue > 0
                ? Math.round((row.revenue / totalRevenue) * 100)
                : 0;
            return (
              <div key={row.name} className="space-y-1">
                <div className="flex justify-between text-[13px]">
                  <span className="font-medium">
                    {row.name}{" "}
                    <span className="text-secondary font-mono-label text-[11px]">
                      ({row.count} bookings)
                    </span>
                  </span>
                  <span className="font-mono-label font-semibold">
                    ₹{row.revenue.toLocaleString("en-IN")} ({pct}%)
                  </span>
                </div>
                <div className="w-full h-2 bg-surface-container rounded-full overflow-hidden">
                  <div
                    className="h-full bg-primary rounded-full"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </AdminShell>
  );
}
