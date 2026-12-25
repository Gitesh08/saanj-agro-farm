"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { readDb, resolveCategories, updatePackagesAndGallery } from "@/lib/store";
import type { GallerySlot, PackageRate } from "@/lib/types";
import AdminShell from "./AdminShell";
import MediaLibrary from "./media/MediaLibrary";
import { fetchGallery, saveGallery } from "@/lib/media";
import { savePackages, useLiveData } from "@/lib/liveData";
import { adminToast, beginRouteTransition } from "@/lib/adminToast";

interface RatesGalleryClientProps {
  initialGallerySlots: GallerySlot[];
}

export default function RatesGalleryClient({
  initialGallerySlots,
}: RatesGalleryClientProps) {
  // Saved prices come from the database; edits stay in `draft` until "Save prices".
  const live = useLiveData();
  const [draft, setDraft] = useState<PackageRate[] | null>(null);
  const packages = draft ?? live.packages;
  const dirty = draft !== null;
  const [gallerySlots, setGallerySlots] =
    useState<GallerySlot[]>(initialGallerySlots);
  const [savedCategories, setSavedCategories] = useState<string[] | undefined>(undefined);
  const categories = resolveCategories(savedCategories, gallerySlots);
  const [publishing, setPublishing] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => {
      const db = readDb();
      setGallerySlots(db.gallerySlots);
      setSavedCategories(db.galleryCategories);
    }, 0);
    // With R2 connected, the shared gallery list on the server is the source of truth.
    fetchGallery().then((data) => {
      if (!data) return;
      setGallerySlots(data.items);
      setSavedCategories(data.categories ?? undefined);
    });
    return () => clearTimeout(t);
  }, []);

  const updatePkgField = (
    idx: number,
    field: keyof PackageRate,
    value: number | boolean
  ) => {
    setDraft(packages.map((p, i) => (i === idx ? { ...p, [field]: value } : p)));
  };

  async function handlePublish() {
    setPublishing(true);
    const tid = adminToast.loading("Saving package prices…");
    try {
      await savePackages(packages);
      setDraft(null);
      adminToast.update(tid, {
        tone: "success",
        title: "Package prices saved",
        detail: "Updated tariff cards are live on the website.",
      });
    } catch (err) {
      adminToast.update(tid, {
        tone: "error",
        title: "Couldn't save prices",
        detail: err instanceof Error ? err.message : "Try again in a moment.",
      });
    } finally {
      setPublishing(false);
    }
  }

  const commitGallery = (next: GallerySlot[], nextCategories = categories) => {
    setGallerySlots(next);
    setSavedCategories(nextCategories);
    updatePackagesAndGallery({ gallerySlots: next, galleryCategories: nextCategories });
    saveGallery(next, nextCategories).catch((err: Error) =>
      adminToast.error("Gallery sync issue", err.message)
    );
  };

  return (
    <AdminShell
      pageTitle="Pricing & Photos"
    >
      {/* Header & Save Button */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-earthy-teak/15 mb-6">
        <div>
          <h1 className="font-editorial text-[28px] sm:text-[34px] text-roasted-tamarind leading-tight font-normal">
            Pricing &amp; Website Photos
          </h1>
          <p className="text-[13px] text-earthy-teak mt-0.5">
            Set package prices, and manage the photos and videos guests see on the website.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            href="/"
            onClick={beginRouteTransition}
            className="px-3.5 py-2.5 rounded-lg bg-white border border-earthy-teak/20 text-[12px] font-medium text-roasted-tamarind hover:bg-sandstone-courtyard/50"
          >
            View Site
          </Link>
          <button
            type="button"
            disabled={publishing}
            onClick={() => handlePublish()}
            className={`flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-lg text-[13px] font-semibold transition-colors cursor-pointer disabled:opacity-70 ${
              dirty
                ? "bg-terracotta-ink text-white hover:bg-terracotta-deep"
                : "bg-starlit-banyan-night text-warm-khadi-ivory hover:bg-roasted-tamarind"
            }`}
          >
            <span
              className={`material-symbols-outlined text-[18px] leading-none ${
                publishing ? "animate-spin" : ""
              }`}
            >
              {publishing ? "progress_activity" : "cloud_done"}
            </span>
            <span>{publishing ? "Saving..." : dirty ? "Save prices" : "Prices saved"}</span>
          </button>
        </div>
      </div>

      {/* Section 1: Package Pricing */}
      <section className="mb-12 sm:mb-16">
        <div className="mb-5">
          <h2 className="font-editorial text-[26px] sm:text-[30px] leading-tight font-normal">
            Package prices
          </h2>
          <p className="text-[13px] text-earthy-teak mt-1">
            All amounts in rupees. Press Save prices when you&apos;re done.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {packages.map((pkg, idx) => (
            <div
              key={pkg.id}
              className="bg-white/95 border border-earthy-teak/15 rounded-xl p-5 space-y-4"
            >
              <div className="pb-3 border-b border-earthy-teak/10">
                <h3 className="font-editorial text-[22px] text-roasted-tamarind leading-tight">
                  {pkg.name}
                </h3>
                {pkg.subtitle && (
                  <p className="text-[13px] text-earthy-teak mt-0.5">{pkg.subtitle}</p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-mono-label text-[10px] uppercase text-earthy-teak mb-1">
                    Weekday Tariff (₹)
                  </label>
                  <input
                    type="number"
                    value={pkg.weekdayTariff}
                    onChange={(e) =>
                      updatePkgField(
                        idx,
                        "weekdayTariff",
                        Number(e.target.value) || 0
                      )
                    }
                    className="w-full px-3 py-2 rounded-lg bg-warm-khadi-ivory/60 border border-earthy-teak/20 font-mono-label text-[14px] font-semibold text-roasted-tamarind focus:outline-none focus:border-sunset-terracotta"
                  />
                </div>

                <div>
                  <label className="block font-mono-label text-[10px] uppercase text-earthy-teak mb-1">
                    Weekend Tariff (₹)
                  </label>
                  <input
                    type="number"
                    value={pkg.weekendTariff}
                    onChange={(e) =>
                      updatePkgField(
                        idx,
                        "weekendTariff",
                        Number(e.target.value) || 0
                      )
                    }
                    className="w-full px-3 py-2 rounded-lg bg-warm-khadi-ivory/60 border border-earthy-teak/20 font-mono-label text-[14px] font-semibold text-roasted-tamarind focus:outline-none focus:border-sunset-terracotta"
                  />
                </div>

                <div>
                  <label className="block font-mono-label text-[10px] uppercase text-earthy-teak mb-1">
                    Child 5–10y (₹)
                  </label>
                  <input
                    type="number"
                    value={pkg.childBase}
                    onChange={(e) =>
                      updatePkgField(
                        idx,
                        "childBase",
                        Number(e.target.value) || 0
                      )
                    }
                    className="w-full px-3 py-2 rounded-lg bg-warm-khadi-ivory/60 border border-earthy-teak/20 font-mono-label text-[14px] font-semibold text-roasted-tamarind focus:outline-none focus:border-sunset-terracotta"
                  />
                </div>

                <div>
                  <label className="block font-mono-label text-[10px] uppercase text-earthy-teak mb-1">
                    AC Add-on (₹)
                  </label>
                  <input
                    type="number"
                    value={pkg.acAddon}
                    onChange={(e) =>
                      updatePkgField(
                        idx,
                        "acAddon",
                        Number(e.target.value) || 0
                      )
                    }
                    className="w-full px-3 py-2 rounded-lg bg-warm-khadi-ivory/60 border border-earthy-teak/20 font-mono-label text-[14px] font-semibold text-roasted-tamarind focus:outline-none focus:border-sunset-terracotta"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Section 2: Website media library */}
      <MediaLibrary
        items={gallerySlots}
        categories={categories}
        onCommit={commitGallery}
        onToast={(msg) => adminToast.success(msg)}
      />

    </AdminShell>
  );
}
