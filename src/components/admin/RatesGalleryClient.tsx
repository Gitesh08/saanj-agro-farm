"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { readDb, updatePackagesAndGallery } from "@/lib/store";
import type { GallerySlot, PackageRate } from "@/lib/types";
import AdminShell from "./AdminShell";

interface RatesGalleryClientProps {
  initialPackages: PackageRate[];
  initialGallerySlots: GallerySlot[];
  initialAutoSync: boolean;
  liveGuestsCount: number;
}

export default function RatesGalleryClient({
  initialPackages,
  initialGallerySlots,
  initialAutoSync,
  liveGuestsCount,
}: RatesGalleryClientProps) {
  const [packages, setPackages] = useState<PackageRate[]>(initialPackages);
  const [gallerySlots, setGallerySlots] =
    useState<GallerySlot[]>(initialGallerySlots);
  const [dirty, setDirty] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [editingSlot, setEditingSlot] = useState<GallerySlot | null>(null);
  const [slotUrlInput, setSlotUrlInput] = useState("");

  useEffect(() => {
    const db = readDb();
    setPackages(db.packages);
    setGallerySlots(db.gallerySlots);
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const updatePkgField = (
    idx: number,
    field: keyof PackageRate,
    value: number | boolean
  ) => {
    setPackages((prev) =>
      prev.map((p, i) => (i === idx ? { ...p, [field]: value } : p))
    );
    setDirty(true);
  };

  async function handlePublish(
    nextPackages = packages,
    nextSlots = gallerySlots
  ) {
    setPublishing(true);
    try {
      updatePackagesAndGallery({
        packages: nextPackages,
        gallerySlots: nextSlots,
        autoSync: initialAutoSync,
      });
      setDirty(false);
      showToast("Pricing & photos saved to browser demo store");
    } finally {
      setPublishing(false);
    }
  }

  const handleOpenReplace = (slot: GallerySlot) => {
    setEditingSlot(slot);
    setSlotUrlInput(slot.url);
  };

  const handleSaveSlotUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSlot || !slotUrlInput.trim()) return;
    const nextSlots = gallerySlots.map((s) =>
      s.id === editingSlot.id ? { ...s, url: slotUrlInput.trim() } : s
    );
    setGallerySlots(nextSlots);
    setEditingSlot(null);
    await handlePublish(packages, nextSlots);
  };

  const handleFileUpload = (
    slotId: string,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      if (typeof reader.result === "string") {
        const nextSlots = gallerySlots.map((s) =>
          s.id === slotId
            ? { ...s, url: reader.result as string, filename: file.name }
            : s
        );
        setGallerySlots(nextSlots);
        await handlePublish(packages, nextSlots);
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <AdminShell
      liveGuestsCount={liveGuestsCount}
      pageTitle="Pricing & Photos"
    >
      {toast && (
        <div className="fixed bottom-5 right-5 left-5 sm:left-auto z-50 flex items-center gap-2 bg-starlit-banyan-night text-warm-khadi-ivory px-4 py-3 rounded-xl shadow-xl text-[13px]">
          <span className="material-symbols-outlined text-marigold-dusk text-[20px]">
            check_circle
          </span>
          <span>{toast}</span>
        </div>
      )}

      {/* Header & Save Button */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-earthy-teak/15 mb-6">
        <div>
          <h1 className="font-editorial text-[28px] sm:text-[34px] text-roasted-tamarind leading-tight font-normal">
            Pricing &amp; Website Photos
          </h1>
          <p className="text-[13px] text-earthy-teak mt-0.5">
            Update package rates and replace photos shown on the resort website.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            href="/"
            className="px-3.5 py-2.5 rounded-lg bg-white border border-earthy-teak/20 text-[12px] font-medium text-roasted-tamarind hover:bg-sandstone-courtyard/50"
          >
            View Site
          </Link>
          <button
            type="button"
            disabled={publishing}
            onClick={() => handlePublish()}
            className={`flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-lg text-[13px] font-semibold transition-colors cursor-pointer ${
              dirty
                ? "bg-sunset-terracotta text-white hover:bg-primary"
                : "bg-starlit-banyan-night text-warm-khadi-ivory hover:bg-roasted-tamarind"
            }`}
          >
            <span className="material-symbols-outlined text-[18px]">
              cloud_done
            </span>
            <span>{publishing ? "Saving..." : dirty ? "Save Changes" : "Published"}</span>
          </button>
        </div>
      </div>

      {/* Section 1: Package Pricing */}
      <section className="mb-10">
        <h2 className="font-mono-label text-[11px] uppercase tracking-[0.1em] text-earthy-teak font-semibold mb-4">
          1. Package Tariffs (INR)
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {packages.map((pkg, idx) => (
            <div
              key={pkg.id}
              className="bg-white/95 border border-earthy-teak/15 rounded-xl p-5 space-y-4"
            >
              <div className="flex items-start justify-between gap-2 pb-3 border-b border-earthy-teak/10">
                <div>
                  <span className="font-mono-label text-[10px] uppercase text-paddy-olive font-semibold">
                    {pkg.subtitle}
                  </span>
                  <h3 className="font-editorial text-[22px] text-roasted-tamarind leading-tight">
                    {pkg.name}
                  </h3>
                </div>
                <span className="font-mono-label text-[10px] px-2 py-0.5 rounded bg-sandstone-courtyard text-earthy-teak">
                  {pkg.capacityNote}
                </span>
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

      {/* Section 2: Website Photos */}
      <section>
        <h2 className="font-mono-label text-[11px] uppercase tracking-[0.1em] text-earthy-teak font-semibold mb-4">
          2. Website Photo Slots ({gallerySlots.length})
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {gallerySlots.map((slot) => (
            <div
              key={slot.id}
              className="bg-white/95 border border-earthy-teak/15 rounded-xl p-4 flex flex-col justify-between gap-3"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <span className="text-[14px] font-semibold text-roasted-tamarind truncate">
                    {slot.label}
                  </span>
                  <span className="font-mono-label text-[10px] px-2 py-0.5 rounded bg-sandstone-courtyard text-earthy-teak shrink-0">
                    {slot.slotCode}
                  </span>
                </div>

                <div className="relative w-full aspect-video rounded-lg overflow-hidden bg-sandstone-courtyard">
                  <img
                    src={slot.url}
                    alt={slot.label}
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <label className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg bg-sandstone-courtyard/80 hover:bg-sandstone-courtyard text-roasted-tamarind text-[12px] font-medium cursor-pointer transition-colors">
                  <span className="material-symbols-outlined text-[16px]">
                    upload_file
                  </span>
                  <span>Upload</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleFileUpload(slot.id, e)}
                  />
                </label>

                <button
                  type="button"
                  onClick={() => handleOpenReplace(slot)}
                  className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg border border-earthy-teak/20 hover:bg-warm-khadi-ivory text-roasted-tamarind text-[12px] font-medium cursor-pointer transition-colors"
                >
                  <span className="material-symbols-outlined text-[16px] text-sunset-terracotta">
                    link
                  </span>
                  <span>Paste URL</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Replace URL Modal */}
      {editingSlot && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={handleSaveSlotUrl}
            className="w-full max-w-md bg-warm-khadi-ivory rounded-xl p-5 shadow-2xl border border-earthy-teak/20 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-editorial text-[22px] text-roasted-tamarind">
                Update {editingSlot.label}
              </h3>
              <button
                type="button"
                onClick={() => setEditingSlot(null)}
                className="p-1 text-earthy-teak hover:text-roasted-tamarind cursor-pointer"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div>
              <label className="block font-mono-label text-[11px] uppercase text-earthy-teak mb-1">
                Image URL
              </label>
              <input
                required
                type="url"
                value={slotUrlInput}
                onChange={(e) => setSlotUrlInput(e.target.value)}
                className="w-full px-3 py-2.5 rounded-lg bg-white border border-earthy-teak/25 text-[13px] outline-none focus:border-sunset-terracotta"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingSlot(null)}
                className="px-4 py-2 text-[13px] text-earthy-teak hover:text-roasted-tamarind cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-lg bg-sunset-terracotta text-white text-[13px] font-semibold cursor-pointer"
              >
                Save &amp; Publish
              </button>
            </div>
          </form>
        </div>
      )}
    </AdminShell>
  );
}
