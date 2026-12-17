"use client";

import { useEffect, useState } from "react";
import type { GallerySlot, MediaKind } from "./types";
import { compressImage, compressVideo } from "./compress";

/**
 * Upload limits. The owner can pick large phone originals; the browser compresses
 * them before upload, so what is stored stays small (see compress.ts).
 * The Worker enforces the stored limits again on the server side.
 */
export const MEDIA_LIMITS = {
  maxItems: 30,
  image: {
    maxBytes: 10 * 1024 * 1024,
    storedMaxBytes: 10 * 1024 * 1024,
    types: ["image/jpeg", "image/png", "image/webp", "image/avif"],
    label: "JPG, PNG, WebP or AVIF",
  },
  video: {
    // Phones record ~100-350 MB per minute; compression brings that to ~35-40 MB.
    maxBytes: 300 * 1024 * 1024,
    storedMaxBytes: 60 * 1024 * 1024,
    maxSeconds: 60,
    types: ["video/mp4", "video/quicktime", "video/webm"],
    label: "MP4, MOV or WebM",
  },
} as const;

export const ACCEPT_ATTR = [
  ...MEDIA_LIMITS.image.types,
  ...MEDIA_LIMITS.video.types,
].join(",");

export function formatBytes(bytes = 0) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  const mb = bytes / (1024 * 1024);
  return `${mb >= 100 ? Math.round(mb) : mb.toFixed(1)} MB`;
}

export function formatDuration(sec = 0) {
  const s = Math.round(sec);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

export const kindOf = (item: GallerySlot): MediaKind => item.kind ?? "image";
export const isHomepageSpot = (item: GallerySlot) => Boolean(item.placement);

/* ---------- Where files go ---------- */

/** e.g. "/api" when the Worker runs on the same domain. */
const MEDIA_API = process.env.NEXT_PUBLIC_MEDIA_API;
/** Where stored files are served: "/files" (same site, works on *.pages.dev). */
export const MEDIA_CDN = process.env.NEXT_PUBLIC_MEDIA_CDN;
export const usesR2 = Boolean(MEDIA_API && MEDIA_CDN);

/** Shown when the Worker says the session has ended (signed out elsewhere, or 7 days passed). */
const SIGN_IN_ERROR = "You've been signed out. Reload the page and sign in again.";
const SETUP_ERROR = "Finish setting up your sign-in first (passkey and recovery codes).";

/* ---------- Validation ---------- */

export interface CheckedFile {
  file: File;
  kind: MediaKind;
  previewUrl: string;
  width?: number;
  height?: number;
  durationSec?: number;
  error?: string;
}

function readImageSize(url: string) {
  return new Promise<{ width: number; height: number } | null>((resolve) => {
    const img = new Image();
    img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

function readVideoMeta(url: string) {
  return new Promise<{ width: number; height: number; durationSec: number } | null>(
    (resolve) => {
      const v = document.createElement("video");
      v.preload = "metadata";
      v.muted = true;
      v.onloadedmetadata = () =>
        resolve({ width: v.videoWidth, height: v.videoHeight, durationSec: v.duration });
      v.onerror = () => resolve(null);
      setTimeout(() => resolve(null), 10000);
      v.src = url;
    }
  );
}

export async function checkFile(file: File): Promise<CheckedFile> {
  const previewUrl = URL.createObjectURL(file);
  const isImage = (MEDIA_LIMITS.image.types as readonly string[]).includes(file.type);
  // Some Android browsers report an empty type for .mov files.
  const isVideo =
    (MEDIA_LIMITS.video.types as readonly string[]).includes(file.type) ||
    (!file.type && /\.(mp4|mov|webm)$/i.test(file.name));

  if (!isImage && !isVideo) {
    return {
      file,
      kind: file.type.startsWith("video") ? "video" : "image",
      previewUrl,
      error: `This file type isn't supported. Use ${MEDIA_LIMITS.image.label} for photos or ${MEDIA_LIMITS.video.label} for videos.`,
    };
  }

  if (isImage) {
    if (file.size > MEDIA_LIMITS.image.maxBytes) {
      return {
        file,
        kind: "image",
        previewUrl,
        error: `Photo is ${formatBytes(file.size)}. The limit is ${formatBytes(MEDIA_LIMITS.image.maxBytes)}.`,
      };
    }
    const size = await readImageSize(previewUrl);
    if (!size) {
      return {
        file,
        kind: "image",
        previewUrl,
        error: "This browser can't open this photo. Try saving it as JPG first.",
      };
    }
    return { file, kind: "image", previewUrl, ...size };
  }

  if (file.size > MEDIA_LIMITS.video.maxBytes) {
    return {
      file,
      kind: "video",
      previewUrl,
      error: `Video is ${formatBytes(file.size)}. The limit is ${formatBytes(MEDIA_LIMITS.video.maxBytes)}.`,
    };
  }
  const meta = await readVideoMeta(previewUrl);
  if (!meta) {
    // Some phones record HEVC files this browser can't preview; compression may still read them.
    return { file, kind: "video", previewUrl };
  }
  if (meta.durationSec > MEDIA_LIMITS.video.maxSeconds + 0.5) {
    return {
      file,
      kind: "video",
      previewUrl,
      ...meta,
      error: `Video runs ${formatDuration(meta.durationSec)}. Keep it under ${MEDIA_LIMITS.video.maxSeconds} seconds.`,
    };
  }
  return { file, kind: "video", previewUrl, ...meta };
}

/* ---------- Browser storage (demo mode) ---------- */

const DB_NAME = "saanj-media";
const STORE = "files";

function openIdb() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function idb<T>(mode: IDBTransactionMode, run: (s: IDBObjectStore) => IDBRequest<T>) {
  const db = await openIdb();
  return new Promise<T>((resolve, reject) => {
    const req = run(db.transaction(STORE, mode).objectStore(STORE));
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function saveInBrowser(blob: Blob, onProgress: (pct: number) => void) {
  const key = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  onProgress(50);
  await idb("readwrite", (s) => s.put(blob, key));
  onProgress(100);
  return `idb:${key}`;
}

/* ---------- R2 through the Worker ---------- */

type Role = "image" | "thumb" | "video" | "poster";

function uploadToR2(blob: Blob, role: Role, onProgress: (pct: number) => void) {
  return new Promise<string>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `${MEDIA_API}/admin/media?role=${role}`);
    xhr.withCredentials = true; // the session cookie
    xhr.setRequestHeader("Content-Type", blob.type || "application/octet-stream");
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress((e.loaded / e.total) * 100);
    xhr.onload = () => {
      let res: { url?: string; error?: string } = {};
      try {
        res = JSON.parse(xhr.responseText);
      } catch {
        /* non-JSON error page */
      }
      if (xhr.status < 300 && res.url) return resolve(res.url);
      if (xhr.status === 401) return reject(new Error(SIGN_IN_ERROR));
      if (xhr.status === 403 && /setting up/.test(res.error ?? "")) return reject(new Error(SETUP_ERROR));
      reject(new Error(res.error || `Upload failed (${xhr.status}).`));
    };
    xhr.onerror = () => reject(new Error("Network error. Check the connection and try again."));
    xhr.send(blob);
  });
}

function storeBlob(blob: Blob, role: Role, onProgress: (pct: number) => void) {
  return usesR2 ? uploadToR2(blob, role, onProgress) : saveInBrowser(blob, onProgress);
}

async function removeUrl(url?: string) {
  if (!url) return;
  if (url.startsWith("idb:")) {
    await idb("readwrite", (s) => s.delete(url.slice(4)));
    const cached = objectUrls.get(url);
    if (cached) URL.revokeObjectURL(cached);
    objectUrls.delete(url);
    return;
  }
  if (usesR2 && MEDIA_CDN && url.startsWith(MEDIA_CDN)) {
    const key = url.slice(MEDIA_CDN.length).replace(/^\//, "");
    await fetch(`${MEDIA_API}/admin/media/${key}`, {
      method: "DELETE",
      credentials: "include",
    });
  }
  // Older Cloudinary files are left alone (deleting needs a signed server call).
}

/** Deletes every stored file of an item (full size, thumbnail, poster). */
export async function removeItemFiles(item: Pick<GallerySlot, "url" | "thumbUrl" | "posterUrl">) {
  await Promise.allSettled([removeUrl(item.url), removeUrl(item.thumbUrl), removeUrl(item.posterUrl)]);
}

/* ---------- Compress + upload ---------- */

export type Stage = "optimizing" | "uploading";

export type ProcessedMedia = Pick<
  GallerySlot,
  "kind" | "url" | "thumbUrl" | "posterUrl" | "sizeBytes" | "originalBytes" | "width" | "height" | "durationSec" | "filename"
> & { note?: string };

export async function processAndUpload(
  checked: CheckedFile,
  onStage: (stage: Stage, pct: number) => void
): Promise<ProcessedMedia> {
  const { file } = checked;

  if (checked.kind === "image") {
    onStage("optimizing", 30);
    const img = await compressImage(file);
    onStage("uploading", 0);
    const url = await storeBlob(img.blob, "image", (p) => onStage("uploading", p * 0.9));
    const thumbUrl = img.thumb ? await storeBlob(img.thumb, "thumb", () => {}) : undefined;
    onStage("uploading", 100);
    return {
      kind: "image",
      url,
      thumbUrl,
      sizeBytes: img.blob.size,
      originalBytes: file.size,
      width: img.width,
      height: img.height,
      filename: file.name,
    };
  }

  onStage("optimizing", 0);
  const vid = await compressVideo(file, (p) => onStage("optimizing", p));
  if (vid.blob.size > MEDIA_LIMITS.video.storedMaxBytes) {
    throw new Error(
      `${vid.note ?? "This video is still too large."} It needs to be under ${formatBytes(
        MEDIA_LIMITS.video.storedMaxBytes
      )}. Try Chrome or Safari, or a shorter clip.`
    );
  }
  onStage("uploading", 0);
  const url = await storeBlob(vid.blob, "video", (p) => onStage("uploading", p * 0.95));
  const posterUrl = vid.poster ? await storeBlob(vid.poster, "poster", () => {}) : undefined;
  onStage("uploading", 100);
  return {
    kind: "video",
    url,
    posterUrl,
    sizeBytes: vid.blob.size,
    originalBytes: file.size,
    width: vid.width ?? checked.width,
    height: vid.height ?? checked.height,
    durationSec: vid.durationSec ?? checked.durationSec,
    filename: file.name,
    note: vid.note,
  };
}

/* ---------- Gallery list (shared with guests when R2 is on) ---------- */

export interface GalleryData {
  items: GallerySlot[];
  /** Saved category order, or null when none has been saved yet (use the defaults). */
  categories: string[] | null;
}

/** Returns the live gallery from the Worker, or null in demo mode / on error. */
export async function fetchGallery(): Promise<GalleryData | null> {
  if (!usesR2) return null;
  try {
    const res = await fetch(`${MEDIA_API}/gallery`, { credentials: "omit" });
    if (!res.ok) return null;
    const data = await res.json();
    if (!Array.isArray(data.items) || !data.items.length) return null;
    const categories = Array.isArray(data.categories) && data.categories.length ? data.categories : null;
    return { items: data.items, categories };
  } catch {
    return null;
  }
}

export async function saveGallery(items: GallerySlot[], categories: string[]) {
  if (!usesR2) return;
  const res = await fetch(`${MEDIA_API}/admin/gallery`, {
    method: "PUT",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ items, categories }),
  });
  if (res.status === 401) throw new Error(SIGN_IN_ERROR);
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || `Couldn't save the gallery (${res.status}).`);
  }
}

/* ---------- Resolving "idb:" URLs for display ---------- */

const objectUrls = new Map<string, string>();

async function resolveUrl(url: string) {
  if (!url.startsWith("idb:")) return url;
  const hit = objectUrls.get(url);
  if (hit) return hit;
  try {
    const blob = await idb<Blob | undefined>("readonly", (s) => s.get(url.slice(4)));
    if (!blob) return "";
    const obj = URL.createObjectURL(blob);
    objectUrls.set(url, obj);
    return obj;
  } catch {
    return "";
  }
}

const isLocal = (u?: string) => Boolean(u?.startsWith("idb:"));

/**
 * Returns the items with browser-stored files swapped for object URLs (same order).
 * Items still loading, or whose file is gone, come back with an empty url.
 */
export function useResolvedMedia<T extends GallerySlot>(items: T[]): T[] {
  const [resolved, setResolved] = useState<Record<string, string>>({});
  const key = items.map((i) => `${i.url}|${i.thumbUrl ?? ""}|${i.posterUrl ?? ""}`).join(",");

  useEffect(() => {
    let alive = true;
    const urls = items
      .flatMap((i) => [i.url, i.thumbUrl, i.posterUrl])
      .filter((u): u is string => isLocal(u));
    if (!urls.length) return;
    Promise.all(urls.map(async (u) => [u, await resolveUrl(u)] as const)).then(
      (pairs) => alive && setResolved((prev) => ({ ...prev, ...Object.fromEntries(pairs) }))
    );
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const pick = (u?: string) => (isLocal(u) ? resolved[u as string] || undefined : u);
  return items.map((i) =>
    isLocal(i.url) || isLocal(i.thumbUrl) || isLocal(i.posterUrl)
      ? { ...i, url: pick(i.url) ?? "", thumbUrl: pick(i.thumbUrl), posterUrl: pick(i.posterUrl) }
      : i
  );
}
