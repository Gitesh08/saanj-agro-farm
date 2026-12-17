"use client";

import { useState } from "react";
import { getSlotCategory } from "@/lib/store";
import { GALLERY_CATEGORIES } from "@/lib/types";
import type { GalleryCategory, GallerySlot } from "@/lib/types";
import {
  ACCEPT_ATTR,
  checkFile,
  formatBytes,
  formatDuration,
  isHomepageSpot,
  kindOf,
  processAndUpload,
  type Stage,
} from "@/lib/media";
import Sheet from "./Sheet";

interface MediaDetailSheetProps {
  item: GallerySlot;
  /** Same item with a displayable url. */
  displayUrl: string;
  posterUrl?: string;
  onClose: () => void;
  /** `replaced` holds the old files to delete after a successful replace. */
  onChange: (next: GallerySlot, replaced?: GallerySlot) => void;
  onDelete: (item: GallerySlot) => void;
}

export default function MediaDetailSheet({
  item,
  displayUrl,
  posterUrl,
  onClose,
  onChange,
  onDelete,
}: MediaDetailSheetProps) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [stage, setStage] = useState<Stage>("optimizing");
  const [error, setError] = useState("");

  const kind = kindOf(item);
  const spot = isHomepageSpot(item);
  const category = getSlotCategory(item);

  const handleReplace = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setError("");
    const checked = await checkFile(file);
    if (checked.error) {
      URL.revokeObjectURL(checked.previewUrl);
      return setError(checked.error);
    }
    if (spot && checked.kind !== "image") {
      URL.revokeObjectURL(checked.previewUrl);
      return setError("This homepage spot needs a photo, not a video.");
    }
    setProgress(0);
    try {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { note, ...media } = await processAndUpload(checked, (st, pct) => {
        setStage(st);
        setProgress(pct);
      });
      onChange(
        {
          ...item,
          thumbUrl: undefined,
          posterUrl: undefined,
          durationSec: undefined,
          ...media,
          createdAt: new Date().toISOString(),
        },
        item
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      URL.revokeObjectURL(checked.previewUrl);
      setProgress(null);
    }
  };

  const details: [string, string][] = [
    ["Type", kind === "video" ? "Video" : "Photo"],
    ...(item.sizeBytes
      ? [
          [
            "Size",
            item.originalBytes && item.originalBytes > item.sizeBytes
              ? `${formatBytes(item.sizeBytes)} (was ${formatBytes(item.originalBytes)})`
              : formatBytes(item.sizeBytes),
          ] as [string, string],
        ]
      : []),
    ...(item.width && item.height
      ? [["Dimensions", `${item.width} × ${item.height}`] as [string, string]]
      : []),
    ...(item.durationSec ? [["Length", formatDuration(item.durationSec)] as [string, string]] : []),
    ...(item.createdAt
      ? [
          [
            "Added",
            new Date(item.createdAt).toLocaleDateString("en-IN", {
              day: "numeric",
              month: "short",
              year: "numeric",
            }),
          ] as [string, string],
        ]
      : []),
  ];

  const uploading = progress !== null;

  return (
    <Sheet
      title={kind === "video" ? "Video details" : "Photo details"}
      subtitle={item.filename}
      onClose={onClose}
      locked={uploading}
      wide
    >
      <div className="grid gap-5 md:grid-cols-[1.35fr_1fr]">
        <div className="relative rounded-xl overflow-hidden bg-starlit-banyan-night flex items-center justify-center aspect-[4/3] md:aspect-auto md:min-h-[360px]">
          {!displayUrl ? (
            <span className="text-[13px] text-warm-khadi-ivory/70">File not found in this browser</span>
          ) : kind === "video" ? (
            <video
              key={displayUrl}
              src={displayUrl}
              poster={posterUrl}
              controls
              playsInline
              preload="metadata"
              className="w-full h-full max-h-[60dvh] object-contain"
            />
          ) : (
            <img src={displayUrl} alt="" className="w-full h-full max-h-[60dvh] object-contain" />
          )}
          {uploading && (
            <div className="absolute inset-0 bg-starlit-banyan-night/70 flex flex-col items-center justify-center gap-3 px-8">
              <span className="text-[13px] font-semibold text-warm-khadi-ivory">
                {stage === "optimizing" ? "Optimising" : "Uploading"} new file ·{" "}
                {Math.round(progress)}%
              </span>
              <div className="w-full max-w-[220px] h-1.5 rounded-full bg-white/20 overflow-hidden">
                <div className="h-full bg-marigold-dusk transition-[width]" style={{ width: `${progress}%` }} />
              </div>
            </div>
          )}
        </div>

        <div className="flex flex-col gap-5">
          {spot && (
            <div className="flex gap-2.5 rounded-xl bg-sandstone-courtyard/80 p-3.5">
              <span className="material-symbols-outlined text-[20px] leading-none text-sunset-terracotta mt-px">home</span>
              <p className="text-[13px] leading-snug">
                <strong className="font-semibold">On the homepage: {item.placement}.</strong>{" "}
                <span className="text-earthy-teak">You can replace this photo, but not delete it.</span>
              </p>
            </div>
          )}

          <fieldset>
            <legend className="text-[13px] font-semibold mb-2">Category</legend>
            <div className="flex flex-wrap gap-1.5">
              {GALLERY_CATEGORIES.map((c) => {
                const active = c === category;
                return (
                  <button
                    key={c}
                    type="button"
                    aria-pressed={active}
                    onClick={() => !active && onChange({ ...item, category: c as GalleryCategory })}
                    className={`px-3 py-1.5 rounded-full text-[12px] font-semibold border transition-colors cursor-pointer ${
                      active
                        ? "bg-roasted-tamarind border-roasted-tamarind text-warm-khadi-ivory"
                        : "bg-white/70 border-earthy-teak/20 text-roasted-tamarind hover:border-earthy-teak/45"
                    }`}
                  >
                    {c}
                  </button>
                );
              })}
            </div>
          </fieldset>

          <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-[13px]">
            {details.map(([k, v]) => (
              <div key={k}>
                <dt className="text-[12px] text-earthy-teak">{k}</dt>
                <dd className="font-medium tabular-nums">{v}</dd>
              </div>
            ))}
          </dl>

          {error && <p className="text-[13px] font-medium text-error">{error}</p>}

          <div className="mt-auto flex flex-col gap-2">
            <label
              className={`inline-flex items-center justify-center gap-1.5 py-2.5 rounded-lg bg-roasted-tamarind text-warm-khadi-ivory text-[13px] font-semibold hover:bg-starlit-banyan-night transition-colors ${
                uploading ? "opacity-50 pointer-events-none" : "cursor-pointer"
              }`}
            >
              <span className="material-symbols-outlined text-[18px] leading-none">swap_horiz</span>
              Replace file
              <input
                type="file"
                accept={spot ? "image/jpeg,image/png,image/webp,image/avif" : ACCEPT_ATTR}
                className="sr-only"
                onChange={handleReplace}
                disabled={uploading}
              />
            </label>

            {!spot &&
              (confirmDelete ? (
                <div className="rounded-xl border border-error/25 bg-error/5 p-3">
                  <p className="text-[13px] mb-2.5">
                    Delete this {kind === "video" ? "video" : "photo"}? Guests won&apos;t see it in
                    the gallery anymore.
                  </p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className="flex-1 py-2 rounded-lg border border-earthy-teak/25 text-[13px] font-semibold hover:bg-white cursor-pointer"
                    >
                      Keep it
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(item)}
                      className="flex-1 py-2 rounded-lg bg-error text-white text-[13px] font-semibold hover:opacity-90 cursor-pointer"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  disabled={uploading}
                  className="inline-flex items-center justify-center gap-1.5 py-2.5 rounded-lg text-error text-[13px] font-semibold hover:bg-error/8 transition-colors cursor-pointer disabled:opacity-50"
                >
                  <span className="material-symbols-outlined text-[18px] leading-none">delete</span>
                  Delete
                </button>
              ))}
          </div>
        </div>
      </div>
    </Sheet>
  );
}
