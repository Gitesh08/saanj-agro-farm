"use client";

import { useState } from "react";
import { GALLERY_CATEGORIES } from "@/lib/types";
import type { GalleryCategory, GallerySlot } from "@/lib/types";
import {
  formatBytes,
  formatDuration,
  processAndUpload,
  type CheckedFile,
  type Stage,
} from "@/lib/media";
import Sheet from "./Sheet";

interface Row extends CheckedFile {
  id: string;
  category?: GalleryCategory;
  stage?: Stage;
  progress?: number;
  uploadError?: string;
  done?: boolean;
  storedBytes?: number;
  note?: string;
}

interface UploadSheetProps {
  files: CheckedFile[];
  onClose: () => void;
  onUploaded: (items: GallerySlot[]) => void;
}

export default function UploadSheet({ files, onClose, onUploaded }: UploadSheetProps) {
  const [rows, setRows] = useState<Row[]>(() =>
    files.map((f, i) => ({ ...f, id: `${i}-${f.file.name}` }))
  );
  const [busy, setBusy] = useState(false);

  const ready = rows.filter((r) => !r.error && !r.done);
  const rejected = rows.filter((r) => r.error);
  const missingCategory = ready.some((r) => !r.category);
  const failed = rows.some((r) => r.uploadError);

  const patch = (id: string, p: Partial<Row>) =>
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, ...p } : r)));

  const setAll = (category: GalleryCategory) =>
    setRows((prev) => prev.map((r) => (r.error || r.done ? r : { ...r, category })));

  const removeRow = (id: string) => {
    const row = rows.find((r) => r.id === id);
    if (row) URL.revokeObjectURL(row.previewUrl);
    setRows((prev) => prev.filter((r) => r.id !== id));
  };

  const close = () => {
    rows.forEach((r) => URL.revokeObjectURL(r.previewUrl));
    onClose();
  };

  const handleUpload = async () => {
    setBusy(true);
    const added: GallerySlot[] = [];
    for (const row of ready) {
      patch(row.id, { stage: "optimizing", progress: 0, uploadError: undefined });
      try {
        const { note, ...media } = await processAndUpload(row, (stage, pct) =>
          patch(row.id, { stage, progress: pct })
        );
        added.push({
          id: `media-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          category: row.category,
          createdAt: new Date().toISOString(),
          ...media,
        });
        patch(row.id, { done: true, progress: 100, storedBytes: media.sizeBytes, note });
      } catch (err) {
        patch(row.id, {
          stage: undefined,
          progress: undefined,
          uploadError: err instanceof Error ? err.message : "Upload failed",
        });
      }
    }
    setBusy(false);
    if (added.length) onUploaded(added);
    if (added.length === ready.length) close();
  };

  const count = ready.length;

  return (
    <Sheet
      title={count ? `Add ${count} ${count === 1 ? "file" : "files"}` : "Nothing to add"}
      subtitle="Pick a category for each one so guests can filter the gallery."
      onClose={close}
      locked={busy}
      footer={
        <div className="flex flex-col-reverse sm:flex-row sm:items-center gap-3">
          <p className="flex-1 text-[12px] text-earthy-teak">
            {busy
              ? "Keep this page open until every file is done."
              : missingCategory && count > 0
              ? "Every file needs a category before uploading."
              : failed
              ? "Some files didn't upload. Try them again."
              : rejected.length
              ? `${rejected.length} ${rejected.length === 1 ? "file" : "files"} will be skipped.`
              : " "}
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={close}
              disabled={busy}
              className="flex-1 sm:flex-initial px-5 py-2.5 rounded-lg border border-earthy-teak/25 text-[13px] font-semibold text-roasted-tamarind hover:bg-warm-khadi-ivory transition-colors cursor-pointer disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleUpload}
              disabled={busy || !count || missingCategory}
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-lg bg-sunset-terracotta text-white text-[13px] font-semibold hover:bg-primary transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <span
                className={`material-symbols-outlined text-[18px] leading-none ${
                  busy ? "animate-spin" : ""
                }`}
              >
                {busy ? "progress_activity" : "cloud_upload"}
              </span>
              {busy ? "Uploading..." : failed ? "Try again" : "Upload"}
            </button>
          </div>
        </div>
      }
    >
      {count > 1 && (
        <div className="mb-4 rounded-xl bg-sandstone-courtyard/70 p-3.5">
          <p className="text-[12px] font-medium text-earthy-teak mb-2">Same category for all</p>
          <div className="flex gap-1.5 overflow-x-auto -mx-1 px-1 pb-0.5">
            {GALLERY_CATEGORIES.map((c) => {
              const allMatch = ready.every((r) => r.category === c);
              return (
                <button
                  key={c}
                  type="button"
                  disabled={busy}
                  onClick={() => setAll(c)}
                  aria-pressed={allMatch}
                  className={`shrink-0 px-3 py-1.5 rounded-full text-[12px] font-semibold border transition-colors cursor-pointer ${
                    allMatch
                      ? "bg-roasted-tamarind border-roasted-tamarind text-warm-khadi-ivory"
                      : "bg-warm-khadi-ivory border-earthy-teak/20 text-roasted-tamarind hover:border-earthy-teak/45"
                  }`}
                >
                  {c}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <ul className="space-y-2.5">
        {rows.map((r) => (
          <li
            key={r.id}
            className={`flex gap-3 p-2.5 rounded-xl border ${
              r.error ? "border-error/25 bg-error/5" : "border-earthy-teak/15 bg-white/80"
            }`}
          >
            <div className="relative w-16 h-16 sm:w-20 sm:h-20 rounded-lg overflow-hidden bg-sandstone-courtyard shrink-0">
              {r.kind === "video" ? (
                <video src={r.previewUrl} muted playsInline preload="metadata" className="w-full h-full object-cover" />
              ) : (
                <img src={r.previewUrl} alt="" className="w-full h-full object-cover" />
              )}
              {r.kind === "video" && (
                <span className="absolute bottom-1 left-1 inline-flex items-center justify-center w-5 h-5 rounded-full bg-starlit-banyan-night/80 text-white">
                  <span className="material-symbols-outlined text-[14px] leading-none">play_arrow</span>
                </span>
              )}
            </div>

            <div className="flex-1 min-w-0 flex flex-col justify-center gap-1.5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[13px] font-semibold truncate">{r.file.name}</p>
                  <p className="text-[12px] text-earthy-teak">
                    {r.kind === "video" ? "Video" : "Photo"} · {formatBytes(r.file.size)}
                    {r.durationSec ? ` · ${formatDuration(r.durationSec)}` : ""}
                  </p>
                </div>
                {!busy && !r.done && (
                  <button
                    type="button"
                    onClick={() => removeRow(r.id)}
                    aria-label={`Remove ${r.file.name}`}
                    className="inline-flex items-center justify-center w-8 h-8 -mt-1 -mr-1 rounded-full text-earthy-teak hover:text-roasted-tamarind hover:bg-sandstone-courtyard cursor-pointer shrink-0"
                  >
                    <span className="material-symbols-outlined text-[18px] leading-none">close</span>
                  </button>
                )}
              </div>

              {r.error ? (
                <p className="text-[12px] font-medium text-error">{r.error}</p>
              ) : r.done ? (
                <div>
                  <p className="inline-flex items-center gap-1 text-[12px] font-semibold text-paddy-olive">
                    <span className="material-symbols-outlined text-[16px] leading-none">check_circle</span>
                    Added
                    {r.storedBytes && r.storedBytes < r.file.size
                      ? ` · ${formatBytes(r.file.size)} → ${formatBytes(r.storedBytes)}`
                      : ""}
                  </p>
                  {r.note && <p className="text-[12px] text-earthy-teak">{r.note}</p>}
                </div>
              ) : r.progress !== undefined ? (
                <div>
                  <p className="flex justify-between text-[12px] text-earthy-teak mb-1 tabular-nums">
                    <span>{r.stage === "optimizing" ? "Optimising for the web" : "Uploading"}</span>
                    <span>{Math.round(r.progress)}%</span>
                  </p>
                  <div className="h-1.5 rounded-full bg-sandstone-courtyard overflow-hidden" role="progressbar" aria-label={r.stage === "optimizing" ? "Optimising" : "Uploading"} aria-valuenow={Math.round(r.progress)} aria-valuemin={0} aria-valuemax={100}>
                    <div
                      className={`h-full transition-[width] duration-200 ${r.stage === "optimizing" ? "bg-marigold-dusk" : "bg-sunset-terracotta"}`}
                      style={{ width: `${r.progress}%` }}
                    />
                  </div>
                </div>
              ) : (
                <>
                  <label className="relative block">
                    <span className="sr-only">Category for {r.file.name}</span>
                    <select
                      value={r.category ?? ""}
                      onChange={(e) => patch(r.id, { category: e.target.value as GalleryCategory })}
                      disabled={busy}
                      className={`w-full appearance-none pl-3 pr-9 py-2 rounded-lg border text-[13px] font-medium focus:outline-none focus:border-sunset-terracotta cursor-pointer ${
                        r.category
                          ? "bg-warm-khadi-ivory border-earthy-teak/20 text-roasted-tamarind"
                          : "bg-warm-khadi-ivory border-sunset-terracotta/50 text-earthy-teak"
                      }`}
                    >
                      <option value="" disabled>
                        Choose a category
                      </option>
                      {GALLERY_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                    <span className="material-symbols-outlined text-[18px] text-earthy-teak pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 leading-none">
                      expand_more
                    </span>
                  </label>
                  {r.uploadError && (
                    <p className="text-[12px] font-medium text-error">{r.uploadError}</p>
                  )}
                </>
              )}
            </div>
          </li>
        ))}
      </ul>
    </Sheet>
  );
}
