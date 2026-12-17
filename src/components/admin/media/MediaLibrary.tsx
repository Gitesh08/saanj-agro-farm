"use client";

import { useRef, useState } from "react";
import { getSlotCategory } from "@/lib/store";
import type { GallerySlot, MediaKind } from "@/lib/types";
import {
  ACCEPT_ATTR,
  MEDIA_LIMITS,
  checkFile,
  formatBytes,
  formatDuration,
  isHomepageSpot,
  kindOf,
  removeItemFiles,
  useResolvedMedia,
  usesR2,
  type CheckedFile,
} from "@/lib/media";
import UploadSheet from "./UploadSheet";
import MediaDetailSheet from "./MediaDetailSheet";
import CategoriesSheet from "./CategoriesSheet";
import SmartImage from "@/components/media/SmartImage";

interface MediaLibraryProps {
  items: GallerySlot[];
  /** Category names in display order. */
  categories: string[];
  onCommit: (next: GallerySlot[], categories?: string[]) => void;
  onToast: (msg: string) => void;
}

/** "all", "home", or "cat:<name>": prefixed so a category can have any name. */
type Filter = string;
const ALL = "all";
const HOME = "home";
const cat = (name: string) => `cat:${name}`;
type KindFilter = "all" | MediaKind;

export default function MediaLibrary({ items, categories, onCommit, onToast }: MediaLibraryProps) {
  const resolved = useResolvedMedia(items);
  const [filter, setFilter] = useState<Filter>(ALL);
  const [editingCategories, setEditingCategories] = useState(false);
  const [kindFilter, setKindFilter] = useState<KindFilter>("all");
  const [pending, setPending] = useState<CheckedFile[] | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const max = MEDIA_LIMITS.maxItems;
  const used = items.length;
  const left = Math.max(0, max - used);
  const full = left === 0;
  const photos = items.filter((i) => kindOf(i) === "image").length;
  const videos = used - photos;

  const counts = (f: Filter) =>
    f === ALL
      ? used
      : f === HOME
      ? items.filter(isHomepageSpot).length
      : items.filter((i) => cat(getSlotCategory(i)) === f).length;

  const filters: { key: Filter; label: string }[] = [
    { key: ALL, label: "All" },
    { key: HOME, label: "On homepage" },
    ...categories.filter((c) => counts(cat(c)) > 0).map((c) => ({ key: cat(c), label: c })),
  ];
  const activeFilter = filters.some((f) => f.key === filter) ? filter : ALL;

  const visible = resolved.filter((i) => {
    if (kindFilter !== "all" && kindOf(i) !== kindFilter) return false;
    if (activeFilter === ALL) return true;
    if (activeFilter === HOME) return isHomepageSpot(i);
    return cat(getSlotCategory(i)) === activeFilter;
  });

  const handleFiles = async (list: FileList | null) => {
    if (!list?.length) return;
    const files = Array.from(list);
    const checked = await Promise.all(files.map(checkFile));
    let room = left;
    const withRoom = checked.map((c) => {
      if (c.error) return c;
      if (room <= 0) return { ...c, error: "No space left. Delete something to make room." };
      room -= 1;
      return c;
    });
    setPending(withRoom);
  };

  const openPicker = () => inputRef.current?.click();

  const handleUploaded = (added: GallerySlot[]) => {
    onCommit([...added, ...items].slice(0, max));
    onToast(`${added.length} ${added.length === 1 ? "file" : "files"} added to the website`);
  };

  const handleChange = (next: GallerySlot, replaced?: GallerySlot) => {
    onCommit(items.map((i) => (i.id === next.id ? next : i)));
    if (replaced) {
      removeItemFiles(replaced);
      onToast("File replaced");
    } else {
      onToast(`Moved to ${getSlotCategory(next)}`);
    }
  };

  const handleDelete = (item: GallerySlot) => {
    onCommit(items.filter((i) => i.id !== item.id));
    removeItemFiles(item);
    setOpenId(null);
    onToast(kindOf(item) === "video" ? "Video deleted" : "Photo deleted");
  };

  const openItem = items.find((i) => i.id === openId);
  const openResolved = resolved.find((i) => i.id === openId);

  const meterTone = full ? "bg-error" : left <= 3 ? "bg-marigold-dusk" : "bg-paddy-olive";

  return (
    <section
      aria-labelledby="media-heading"
      className="relative"
      onDragOver={(e) => {
        if (!e.dataTransfer.types.includes("Files")) return;
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={(e) => {
        if (e.currentTarget.contains(e.relatedTarget as Node)) return;
        setDragging(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        if (!full) handleFiles(e.dataTransfer.files);
      }}
    >
      <input
        ref={inputRef}
        type="file"
        multiple
        accept={ACCEPT_ATTR}
        className="sr-only"
        tabIndex={-1}
        onChange={(e) => {
          handleFiles(e.target.files);
          e.target.value = "";
        }}
      />

      {/* Heading + action */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-5">
        <div className="max-w-xl">
          <h2 id="media-heading" className="font-editorial text-[26px] sm:text-[30px] leading-tight font-normal">
            Website photos &amp; videos
          </h2>
          <p className="text-[13px] text-earthy-teak mt-1">
            Everything here shows in the guest gallery, sorted by category. Changes go live straight
            away.
          </p>
        </div>
        <button
          type="button"
          onClick={openPicker}
          disabled={full}
          className="inline-flex items-center justify-center gap-1.5 px-5 py-3 sm:py-2.5 rounded-lg bg-sunset-terracotta text-white text-[13px] font-semibold hover:bg-primary transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shrink-0"
        >
          <span className="material-symbols-outlined text-[19px] leading-none">add_photo_alternate</span>
          Add photos or videos
        </button>
      </div>

      {/* Capacity */}
      <div className="rounded-xl bg-white/95 border border-earthy-teak/15 p-4 sm:p-5 mb-5">
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 mb-3">
          <p className="text-[14px]">
            <strong className="text-[22px] font-semibold tabular-nums">{used}</strong>
            <span className="text-earthy-teak"> of {max} spaces used</span>
          </p>
          <p className="text-[13px] text-earthy-teak tabular-nums">
            {photos} {photos === 1 ? "photo" : "photos"} · {videos} {videos === 1 ? "video" : "videos"} ·{" "}
            <span className={full ? "text-error font-semibold" : "text-roasted-tamarind font-semibold"}>
              {full ? "Library full" : `${left} left`}
            </span>
          </p>
        </div>
        <div
          className="h-2 rounded-full bg-sandstone-courtyard overflow-hidden"
          role="meter"
          aria-label="Library space used"
          aria-valuemin={0}
          aria-valuemax={max}
          aria-valuenow={used}
        >
          <div className={`h-full rounded-full ${meterTone} transition-[width] duration-300`} style={{ width: `${(used / max) * 100}%` }} />
        </div>
        <div className="mt-3.5 grid gap-1.5 sm:grid-cols-2 text-[12px] text-earthy-teak">
          <p className="flex items-center gap-1.5">
            <span className="material-symbols-outlined text-[16px] leading-none">image</span>
            Photos: {MEDIA_LIMITS.image.label}, up to {formatBytes(MEDIA_LIMITS.image.maxBytes)}
          </p>
          <p className="flex items-center gap-1.5">
            <span className="material-symbols-outlined text-[16px] leading-none">movie</span>
            Videos: {MEDIA_LIMITS.video.label}, up to {MEDIA_LIMITS.video.maxSeconds} seconds
          </p>
        </div>
        <p className="mt-3 text-[12px] text-earthy-teak">
          Files are optimised on this device before upload, so phone photos and videos upload
          quickly and load fast for guests.
          {!usesR2 && " Demo mode: new files are saved in this browser only until storage is connected."}
        </p>
      </div>

      {/* Filters */}
      <div className="flex flex-col lg:flex-row lg:items-center gap-3 mb-4">
        <div
          role="group"
          aria-label="Filter by category"
          className="flex gap-1.5 overflow-x-auto -mx-4 px-4 sm:mx-0 sm:px-0 pb-0.5 flex-1 min-w-0"
        >
          {filters.map(({ key: f, label }) => {
            const active = f === activeFilter;
            return (
              <button
                key={f}
                type="button"
                aria-pressed={active}
                onClick={() => setFilter(f)}
                className={`shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-[12px] font-semibold border transition-colors cursor-pointer ${
                  active
                    ? "bg-roasted-tamarind border-roasted-tamarind text-warm-khadi-ivory"
                    : "bg-white/80 border-earthy-teak/20 text-roasted-tamarind hover:border-earthy-teak/45"
                }`}
              >
                {label}
                <span className={`tabular-nums ${active ? "text-warm-khadi-ivory/70" : "text-earthy-teak"}`}>
                  {counts(f)}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between gap-2 shrink-0">
        <div
          role="group"
          aria-label="Filter by type"
          className="inline-flex p-1 rounded-lg bg-sandstone-courtyard/80 shrink-0"
        >
          {(
            [
              ["all", "All"],
              ["image", "Photos"],
              ["video", "Videos"],
            ] as const
          ).map(([k, label]) => (
            <button
              key={k}
              type="button"
              aria-pressed={kindFilter === k}
              onClick={() => setKindFilter(k)}
              className={`px-3.5 py-1.5 rounded-md text-[12px] font-semibold transition-colors cursor-pointer ${
                kindFilter === k ? "bg-white text-roasted-tamarind shadow-sm" : "text-earthy-teak hover:text-roasted-tamarind"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => setEditingCategories(true)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-earthy-teak/25 bg-white/80 text-[12px] font-semibold text-roasted-tamarind hover:border-earthy-teak/45 hover:bg-white transition-colors cursor-pointer shrink-0"
        >
          <span className="material-symbols-outlined text-[17px] leading-none">edit</span>
          Edit categories
        </button>
        </div>
      </div>

      {/* Grid */}
      <ul className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
        {!full && activeFilter === ALL && kindFilter === "all" && (
          <li>
            <button
              type="button"
              onClick={openPicker}
              className="w-full aspect-square rounded-xl border-2 border-dashed border-earthy-teak/30 bg-white/50 hover:bg-white hover:border-sunset-terracotta/60 text-earthy-teak hover:text-roasted-tamarind flex flex-col items-center justify-center gap-2 px-3 text-center transition-colors cursor-pointer"
            >
              <span className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-sunset-terracotta text-white">
                <span className="material-symbols-outlined text-[24px] leading-none">add</span>
              </span>
              <span className="text-[13px] font-semibold text-roasted-tamarind">Add new</span>
              <span className="text-[12px] hidden sm:block">or drop files here</span>
            </button>
          </li>
        )}

        {visible.map((item) => {
          const kind = kindOf(item);
          return (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => setOpenId(item.id)}
                className="group w-full text-left cursor-pointer rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sunset-terracotta"
              >
                <span className="relative block aspect-square rounded-xl overflow-hidden bg-sandstone-courtyard ring-1 ring-earthy-teak/10 group-hover:ring-2 group-hover:ring-sunset-terracotta/50 transition-shadow">
                  {!item.url ? (
                    <span className="absolute inset-0 flex items-center justify-center text-[12px] text-earthy-teak">
                      Loading…
                    </span>
                  ) : kind === "video" && !item.posterUrl ? (
                    <video
                      src={`${item.url}#t=0.5`}
                      muted
                      playsInline
                      preload="metadata"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <SmartImage
                      src={kind === "video" ? (item.posterUrl as string) : item.url}
                      thumbUrl={kind === "video" ? undefined : item.thumbUrl}
                      width={kind === "video" ? undefined : item.width}
                      height={kind === "video" ? undefined : item.height}
                      sizes="(min-width: 1024px) 220px, (min-width: 640px) 30vw, 46vw"
                      alt=""
                      className="w-full h-full object-cover"
                    />
                  )}

                  {isHomepageSpot(item) && (
                    <span className="absolute top-2 left-2 inline-flex items-center gap-1 px-2 py-1 rounded-md bg-starlit-banyan-night/80 text-warm-khadi-ivory text-[11px] font-semibold">
                      <span className="material-symbols-outlined text-[13px] leading-none">home</span>
                      Homepage
                    </span>
                  )}
                  {kind === "video" && (
                    <span className="absolute bottom-2 right-2 inline-flex items-center gap-0.5 pl-1 pr-2 py-0.5 rounded-md bg-starlit-banyan-night/80 text-white text-[11px] font-semibold tabular-nums">
                      <span className="material-symbols-outlined text-[16px] leading-none">play_arrow</span>
                      {item.durationSec ? formatDuration(item.durationSec) : "Video"}
                    </span>
                  )}
                </span>
                <span className="flex items-center justify-between gap-2 mt-2 px-0.5">
                  <span className="text-[13px] font-semibold truncate">{getSlotCategory(item)}</span>
                  {item.sizeBytes ? (
                    <span className="text-[12px] text-earthy-teak tabular-nums shrink-0">
                      {formatBytes(item.sizeBytes)}
                    </span>
                  ) : null}
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      {visible.length === 0 && (
        <div className="rounded-xl bg-white/70 border border-earthy-teak/15 py-12 px-6 text-center mt-1">
          <p className="text-[14px] font-semibold">Nothing here yet</p>
          <p className="text-[13px] text-earthy-teak mt-1">
            No {kindFilter === "video" ? "videos" : kindFilter === "image" ? "photos" : "files"} match
            this filter.
          </p>
        </div>
      )}

      {full && (
        <p className="mt-4 text-[13px] text-earthy-teak">
          The library holds {max} files. Delete one to add something new.
        </p>
      )}

      {dragging && !full && (
        <div className="pointer-events-none absolute inset-0 z-10 rounded-2xl border-2 border-dashed border-sunset-terracotta bg-warm-khadi-ivory/90 flex flex-col items-center justify-center gap-2">
          <span className="material-symbols-outlined text-[36px] leading-none text-sunset-terracotta">upload</span>
          <p className="text-[15px] font-semibold">Drop to add</p>
          <p className="text-[13px] text-earthy-teak">{left} spaces left</p>
        </div>
      )}

      {pending && (
        <UploadSheet files={pending} categories={categories} onClose={() => setPending(null)} onUploaded={handleUploaded} />
      )}

      {editingCategories && (
        <CategoriesSheet
          categories={categories}
          items={items}
          onClose={() => setEditingCategories(false)}
          onSave={(nextCategories, nextItems) => {
            onCommit(nextItems, nextCategories);
            setEditingCategories(false);
            setFilter(ALL);
            onToast("Categories saved");
          }}
        />
      )}

      {openItem && (
        <MediaDetailSheet
          key={openItem.id}
          item={openItem}
          displayUrl={openResolved?.url ?? ""}
          posterUrl={openResolved?.posterUrl}
          categories={categories}
          onClose={() => setOpenId(null)}
          onChange={handleChange}
          onDelete={handleDelete}
        />
      )}
    </section>
  );
}
