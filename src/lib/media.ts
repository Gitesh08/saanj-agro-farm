"use client";

import { useEffect, useState } from "react";
import type { GallerySlot, MediaKind } from "./types";

/**
 * Limits sized for the Cloudinary Free plan:
 * - hard caps there are 10 MB per image and 100 MB per video;
 * - the plan's 25 monthly credits are shared by storage and bandwidth,
 *   so videos are held to 50 MB / 60 s to keep guest views cheap.
 */
export const MEDIA_LIMITS = {
  maxItems: 30,
  image: {
    maxBytes: 10 * 1024 * 1024,
    types: ["image/jpeg", "image/png", "image/webp", "image/avif"],
    label: "JPG, PNG, WebP or AVIF",
  },
  video: {
    maxBytes: 50 * 1024 * 1024,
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
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function formatDuration(sec = 0) {
  const s = Math.round(sec);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

export const kindOf = (item: GallerySlot): MediaKind => item.kind ?? "image";
export const isHomepageSpot = (item: GallerySlot) => Boolean(item.placement);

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
      v.src = url;
    }
  );
}

export async function checkFile(file: File): Promise<CheckedFile> {
  const previewUrl = URL.createObjectURL(file);
  const isImage = (MEDIA_LIMITS.image.types as readonly string[]).includes(file.type);
  const isVideo = (MEDIA_LIMITS.video.types as readonly string[]).includes(file.type);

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
    if (!size) return { file, kind: "image", previewUrl, error: "This photo couldn't be opened." };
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
    // Some phones record MOV/HEVC files the browser can't preview; let the upload decide.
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

/* ---------- Storage: Cloudinary when configured, else this browser ---------- */

const CLOUD_NAME = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
const UPLOAD_PRESET = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET;
export const usesCloudinary = Boolean(CLOUD_NAME && UPLOAD_PRESET);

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

function uploadToCloudinary(file: File, onProgress: (pct: number) => void) {
  return new Promise<string>((resolve, reject) => {
    const form = new FormData();
    form.append("file", file);
    form.append("upload_preset", UPLOAD_PRESET as string);
    form.append("folder", "saanj-gallery");
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/auto/upload`);
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress((e.loaded / e.total) * 100);
    xhr.onload = () => {
      try {
        const res = JSON.parse(xhr.responseText);
        if (xhr.status < 300 && res.secure_url) resolve(res.secure_url);
        else reject(new Error(res.error?.message || "Upload failed"));
      } catch {
        reject(new Error("Upload failed"));
      }
    };
    xhr.onerror = () => reject(new Error("Network error. Check the connection and try again."));
    xhr.send(form);
  });
}

async function saveInBrowser(file: File, onProgress: (pct: number) => void) {
  const key = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  // Short simulated progress so the demo feels like a real upload.
  for (const pct of [20, 45, 70, 90]) {
    onProgress(pct);
    await new Promise((r) => setTimeout(r, 120));
  }
  await idb("readwrite", (s) => s.put(file, key));
  onProgress(100);
  return `idb:${key}`;
}

export function uploadMedia(file: File, onProgress: (pct: number) => void) {
  return usesCloudinary ? uploadToCloudinary(file, onProgress) : saveInBrowser(file, onProgress);
}

/** Removes a browser-stored file. Cloudinary files need a signed server call (not wired yet). */
export async function removeStoredMedia(url: string) {
  if (!url.startsWith("idb:")) return;
  await idb("readwrite", (s) => s.delete(url.slice(4)));
  const cached = objectUrls.get(url);
  if (cached) URL.revokeObjectURL(cached);
  objectUrls.delete(url);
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

/** Returns the items with browser-stored files swapped for playable object URLs (same order). */
export function useResolvedMedia<T extends GallerySlot>(items: T[]): T[] {
  const [resolved, setResolved] = useState<Record<string, string>>({});
  const key = items.map((i) => i.url).join("|");

  useEffect(() => {
    let alive = true;
    const pending = items.filter((i) => i.url.startsWith("idb:"));
    if (!pending.length) return;
    Promise.all(pending.map(async (i) => [i.url, await resolveUrl(i.url)] as const)).then(
      (pairs) => alive && setResolved((prev) => ({ ...prev, ...Object.fromEntries(pairs) }))
    );
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  // Items still loading (or whose file is gone) come back with an empty url.
  return items.map((i) =>
    i.url.startsWith("idb:") ? { ...i, url: resolved[i.url] ?? "" } : i
  );
}
