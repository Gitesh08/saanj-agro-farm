import { requireAdminAuth } from "@/lib/auth";
import { readDb } from "@/lib/store";
import AdminShell from "@/components/admin/AdminShell";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  await requireAdminAuth();
  const db = readDb();
  const liveGuestsCount = db.bookings
    .filter((b) => b.status !== "Checked-Out")
    .reduce((s, b) => s + b.adults + b.children, 0);

  return (
    <AdminShell liveGuestsCount={liveGuestsCount} pageTitle="Settings">
      <div className="mb-6">
        <span className="font-mono-label text-[11px] uppercase tracking-wider text-primary font-semibold">
          Estate Configuration
        </span>
        <h1 className="text-[28px] font-semibold text-on-surface tracking-tight mt-0.5">
          Saanj Property Settings
        </h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-surface-container-lowest rounded-xl p-6 shadow-sm space-y-3">
          <h2 className="text-[16px] font-semibold">Property Details</h2>
          <div className="text-[13px] space-y-2 text-on-surface-variant">
            <div className="flex justify-between py-1.5 border-b border-surface-container">
              <span>Estate Name</span>
              <strong className="text-on-surface">Saanj Agro Tourism Resort</strong>
            </div>
            <div className="flex justify-between py-1.5 border-b border-surface-container">
              <span>Location</span>
              <strong className="text-on-surface">Palghar Agri Zone #04, MH</strong>
            </div>
            <div className="flex justify-between py-1.5 border-b border-surface-container">
              <span>Check-in / Check-out</span>
              <strong className="text-on-surface">1:00 PM / 11:00 AM</strong>
            </div>
            <div className="flex justify-between py-1.5">
              <span>Primary Host</span>
              <strong className="text-on-surface">Devendra Rao</strong>
            </div>
          </div>
        </div>

        <div className="bg-surface-container-lowest rounded-xl p-6 shadow-sm space-y-3">
          <h2 className="text-[16px] font-semibold">Active Cottages ({db.cottages.length})</h2>
          <div className="space-y-2">
            {db.cottages.map((c) => (
              <div
                key={c.id}
                className="flex items-center justify-between text-[12px] py-1.5 border-b border-surface-container last:border-0"
              >
                <div>
                  <div className="font-medium text-on-surface">{c.name}</div>
                  <div className="font-mono-label text-[11px] text-secondary">
                    {c.subtitle}
                  </div>
                </div>
                <span className="font-mono-label text-[11px] px-2 py-0.5 rounded bg-surface-container-high">
                  Max {c.maxPax} Pax
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </AdminShell>
  );
}
