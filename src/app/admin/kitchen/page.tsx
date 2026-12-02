import { requireAdminAuth } from "@/lib/auth";
import { readDb } from "@/lib/store";
import AdminShell from "@/components/admin/AdminShell";

export const dynamic = "force-dynamic";

export default async function AdminKitchenPage() {
  await requireAdminAuth();
  const db = readDb();
  const active = db.bookings.filter((b) => b.status !== "Checked-Out");
  const vegCount = active
    .filter((b) => b.mealPlan === "veg")
    .reduce((s, b) => s + b.adults + b.children, 0);
  const mixedCount = active
    .filter((b) => b.mealPlan === "mixed")
    .reduce((s, b) => s + b.adults + b.children, 0);

  return (
    <AdminShell
      liveGuestsCount={vegCount + mixedCount}
      pageTitle="Kitchen & Chulha Counter"
    >
      <div className="mb-6">
        <span className="font-mono-label text-[11px] uppercase tracking-wider text-primary font-semibold">
          Earthen Hearth Operations
        </span>
        <h1 className="text-[28px] font-semibold text-on-surface tracking-tight mt-0.5">
          Kitchen &amp; Chulha Counter
        </h1>
        <p className="text-[13px] text-secondary">
          Live meal prep tallies synced with today&apos;s in-house &amp; day-picnic
          guests
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-6">
        <div className="bg-surface-container-lowest rounded-xl p-5 shadow-sm">
          <span className="font-mono-label text-[11px] uppercase text-emerald-800 font-semibold">
            Pure Veg Plates
          </span>
          <div className="text-[32px] font-bold mt-1">{vegCount}</div>
          <p className="text-[12px] text-secondary mt-1">
            Jowar Bhakri, Pithla, Methi Thepla, Farm Dal
          </p>
        </div>
        <div className="bg-surface-container-lowest rounded-xl p-5 shadow-sm">
          <span className="font-mono-label text-[11px] uppercase text-primary font-semibold">
            Gavran Non-Veg Plates
          </span>
          <div className="text-[32px] font-bold mt-1">{mixedCount}</div>
          <p className="text-[12px] text-secondary mt-1">
            Palghar Sukka Chicken, Earthen Rassa, Bhakri
          </p>
        </div>
        <div className="bg-surface-container-lowest rounded-xl p-5 shadow-sm">
          <span className="font-mono-label text-[11px] uppercase text-secondary font-semibold">
            5:30 PM Kulhad Chai
          </span>
          <div className="text-[32px] font-bold mt-1">{vegCount + mixedCount}</div>
          <p className="text-[12px] text-secondary mt-1">
            Ginger-cardamom chulha chai at Sunset Gazebo
          </p>
        </div>
      </div>

      <div className="bg-surface-container-lowest rounded-xl shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-surface-container font-semibold text-[15px]">
          Cottage-Wise Meal Roster
        </div>
        <div className="divide-y divide-surface-container">
          {active.map((b) => (
            <div
              key={b.id}
              className="px-5 py-3 flex flex-wrap items-center justify-between gap-2 text-[13px]"
            >
              <div>
                <span className="font-semibold text-on-surface">
                  {b.cottageName}
                </span>
                <span className="text-secondary ml-2">({b.guestName})</span>
                {b.dietaryNotes && (
                  <p className="text-[11px] text-amber-800 mt-0.5">
                    Note: {b.dietaryNotes}
                  </p>
                )}
              </div>
              <div className="flex items-center gap-3">
                <span className="font-mono-label text-[12px]">
                  {b.adults}A + {b.children}C
                </span>
                <span className="px-2.5 py-0.5 rounded bg-surface-container-high font-mono-label text-[11px]">
                  {b.mealLabel}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </AdminShell>
  );
}
