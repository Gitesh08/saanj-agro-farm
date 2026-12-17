"use client";

/**
 * Browser-side compression, run before anything is uploaded.
 *
 * Photos  -> long side 2560 px, WebP q0.90 (JPEG q0.92 / PNG when the browser
 *            can't write WebP), plus an 800 px thumbnail for fast grids.
 * Videos  -> H.264 + AAC in a fast-start MP4 (plays in every Safari, Chrome,
 *            Firefox and Edge), long side 1920 px at ~5 Mbps, plus a poster frame.
 *
 * Every step falls back to the original file when it can't run or doesn't help.
 */

export const PHOTO_MAX_EDGE = 2560;
export const THUMB_MAX_EDGE = 800;
export const VIDEO_MAX_EDGE = 1920;
const PHOTO_QUALITY = 0.9;
const THUMB_QUALITY = 0.8;

export interface CompressedImage {
  blob: Blob;
  thumb: Blob | null;
  width: number;
  height: number;
  /** True when the original was kept because compressing didn't help. */
  keptOriginal: boolean;
}

export interface CompressedVideo {
  blob: Blob;
  poster: Blob | null;
  width?: number;
  height?: number;
  durationSec?: number;
  keptOriginal: boolean;
  /** Set when compression couldn't run; the caller decides if the original is acceptable. */
  note?: string;
}

/* ---------- shared canvas helpers ---------- */

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("This photo couldn't be opened."));
    img.src = src;
  });
}

function fitWithin(w: number, h: number, maxEdge: number) {
  const scale = Math.min(1, maxEdge / Math.max(w, h));
  return { width: Math.round(w * scale), height: Math.round(h * scale) };
}

/**
 * Downscale in halving steps: a single large drawImage step looks soft or
 * jagged in some browsers, stepping keeps fine detail (leaves, tiles, text).
 */
function drawScaled(source: CanvasImageSource, sw: number, sh: number, tw: number, th: number) {
  let canvas = document.createElement("canvas");
  let cw = sw;
  let ch = sh;
  canvas.width = cw;
  canvas.height = ch;
  let ctx = canvas.getContext("2d")!;
  ctx.drawImage(source, 0, 0, cw, ch);

  while (cw / 2 >= tw && ch / 2 >= th) {
    const next = document.createElement("canvas");
    next.width = Math.round(cw / 2);
    next.height = Math.round(ch / 2);
    const nctx = next.getContext("2d")!;
    nctx.imageSmoothingEnabled = true;
    nctx.imageSmoothingQuality = "high";
    nctx.drawImage(canvas, 0, 0, next.width, next.height);
    canvas.width = 0; // free memory early (matters on iPhones)
    canvas = next;
    ctx = nctx;
    cw = next.width;
    ch = next.height;
  }

  if (cw !== tw || ch !== th) {
    const out = document.createElement("canvas");
    out.width = tw;
    out.height = th;
    const octx = out.getContext("2d")!;
    octx.imageSmoothingEnabled = true;
    octx.imageSmoothingQuality = "high";
    octx.drawImage(canvas, 0, 0, tw, th);
    canvas.width = 0;
    return out;
  }
  return canvas;
}

function toBlob(canvas: HTMLCanvasElement, type: string, quality?: number) {
  return new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));
}

function hasTransparency(canvas: HTMLCanvasElement) {
  const probe = document.createElement("canvas");
  probe.width = Math.min(64, canvas.width);
  probe.height = Math.min(64, canvas.height);
  const ctx = probe.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(canvas, 0, 0, probe.width, probe.height);
  const data = ctx.getImageData(0, 0, probe.width, probe.height).data;
  for (let i = 3; i < data.length; i += 4) if (data[i] < 250) return true;
  return false;
}

/** WebP first; browsers that can't write it silently return PNG, so check the type. */
async function encode(canvas: HTMLCanvasElement, quality: number, mayHaveAlpha: boolean) {
  const webp = await toBlob(canvas, "image/webp", quality);
  if (webp && webp.type === "image/webp") return webp;
  if (mayHaveAlpha && hasTransparency(canvas)) return toBlob(canvas, "image/png");
  return toBlob(canvas, "image/jpeg", Math.min(0.95, quality + 0.02));
}

/* ---------- photos ---------- */

export async function compressImage(file: File): Promise<CompressedImage> {
  const url = URL.createObjectURL(file);
  try {
    // <img> applies EXIF orientation in all current browsers, so photos stay upright.
    const img = await loadImage(url);
    const sw = img.naturalWidth;
    const sh = img.naturalHeight;
    const main = fitWithin(sw, sh, PHOTO_MAX_EDGE);
    const thumbSize = fitWithin(sw, sh, THUMB_MAX_EDGE);
    const mayHaveAlpha = file.type !== "image/jpeg";

    const mainCanvas = drawScaled(img, sw, sh, main.width, main.height);
    let blob = await encode(mainCanvas, PHOTO_QUALITY, mayHaveAlpha);
    const thumbCanvas = drawScaled(mainCanvas, main.width, main.height, thumbSize.width, thumbSize.height);
    const thumb = await encode(thumbCanvas, THUMB_QUALITY, mayHaveAlpha);
    mainCanvas.width = 0;
    thumbCanvas.width = 0;

    // Keep a web-friendly original when it is already small and not oversized.
    const webFriendly = file.type === "image/jpeg" || file.type === "image/webp";
    let keptOriginal = false;
    if (!blob || (webFriendly && main.width === sw && blob.size >= file.size)) {
      blob = file;
      keptOriginal = true;
    }

    return {
      blob,
      thumb: thumb && thumb.size < blob.size ? thumb : null,
      width: keptOriginal ? sw : main.width,
      height: keptOriginal ? sh : main.height,
      keptOriginal,
    };
  } finally {
    URL.revokeObjectURL(url);
  }
}

/* ---------- videos ---------- */

/** Grab a poster frame (WebP/JPEG) from a playable video blob. */
export async function capturePoster(video: Blob, atSec = 0.5): Promise<Blob | null> {
  const url = URL.createObjectURL(video);
  try {
    const el = document.createElement("video");
    el.muted = true;
    el.playsInline = true;
    el.preload = "auto";
    el.src = url;
    await new Promise<void>((resolve, reject) => {
      el.onloadeddata = () => resolve();
      el.onerror = () => reject(new Error("poster"));
      setTimeout(() => reject(new Error("poster timeout")), 15000);
    });
    el.currentTime = Math.min(atSec, Math.max(0, (el.duration || 1) - 0.1));
    await new Promise<void>((resolve) => {
      el.onseeked = () => resolve();
      setTimeout(resolve, 3000);
    });
    const size = fitWithin(el.videoWidth, el.videoHeight, 1280);
    if (!size.width || !size.height) return null;
    const canvas = drawScaled(el, el.videoWidth, el.videoHeight, size.width, size.height);
    const blob = await encode(canvas, 0.82, false);
    canvas.width = 0;
    return blob;
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Bitrate scaled to the output size: ~5 Mbps at 1080p, ~2.5 Mbps at 720p. */
function targetBitrate(width: number, height: number) {
  const pixels = width * height;
  return Math.round(Math.min(6_000_000, Math.max(1_500_000, (pixels / (1920 * 1080)) * 5_000_000)));
}

export async function compressVideo(
  file: File,
  onProgress: (pct: number) => void
): Promise<CompressedVideo> {
  const fallback = async (note: string): Promise<CompressedVideo> => ({
    blob: file,
    poster: await capturePoster(file),
    keptOriginal: true,
    note,
  });

  if (typeof window === "undefined" || !("VideoEncoder" in window)) {
    return fallback("This browser can't compress video, so the original file is used.");
  }

  try {
    // Loaded only when a video is added, so guests never download it.
    const mb = await import("mediabunny");
    const input = new mb.Input({ formats: mb.ALL_FORMATS, source: new mb.BlobSource(file) });
    const track = await input.getPrimaryVideoTrack();
    if (!track) return fallback("No video track found.");

    const dw = await track.getDisplayWidth();
    const dh = await track.getDisplayHeight();
    const out = fitWithin(dw, dh, VIDEO_MAX_EDGE);
    // H.264 needs even dimensions.
    const width = out.width - (out.width % 2);
    const height = out.height - (out.height % 2);
    const bitrate = targetBitrate(width, height);

    const canAvc = await mb.canEncodeVideo("avc", {
      width,
      height,
      quality: new mb.Quality({ bitrate }),
    });
    if (!canAvc) return fallback("This browser can't encode H.264, so the original file is used.");

    const target = new mb.BufferTarget();
    const output = new mb.Output({
      // fastStart puts the index first, so playback starts before the whole file loads.
      format: new mb.Mp4OutputFormat({ fastStart: "in-memory" }),
      target,
    });

    const conversion = await mb.Conversion.init({
      input,
      output,
      tracks: "primary",
      video: {
        codec: "avc",
        ...(width < dw || height < dh
          ? width >= height
            ? { width }
            : { height }
          : {}),
        quality: new mb.Quality({ bitrate }),
        keyFrameInterval: 2,
        forceTranscode: true,
      },
      audio: { codec: "aac", quality: new mb.Quality({ bitrate: 128_000 }) },
      showWarnings: false,
    });

    if (!conversion.isValid) return fallback("This video's format can't be converted here.");
    const lostAudio = conversion.discardedTracks.some((t) => t.track.type === "audio");
    if (lostAudio) {
      return fallback("This browser can't re-encode the sound, so the original file is used.");
    }

    conversion.onProgress = (p) => onProgress(Math.round(p * 100));
    await conversion.execute();
    const durationSec = await input.computeDuration();
    if (!target.buffer) return fallback("Compression produced no output.");

    const blob = new Blob([target.buffer], { type: "video/mp4" });
    if (blob.size >= file.size && file.type === "video/mp4") {
      return { ...(await fallback("")), note: undefined, width: dw, height: dh, durationSec };
    }
    return {
      blob,
      poster: await capturePoster(blob),
      width,
      height,
      durationSec,
      keptOriginal: false,
    };
  } catch {
    return fallback("Compression failed in this browser, so the original file is used.");
  }
}
