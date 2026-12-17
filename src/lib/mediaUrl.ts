/**
 * Builds responsive image sources. The browser picks the smallest file that is
 * sharp on its screen (phone, tablet, retina laptop), and the CDN picks the
 * format: AVIF where supported, else WebP, else JPEG (older Safari).
 *
 * - Cloudinary URLs   -> f_auto,q_auto transforms
 * - R2 files          -> Cloudflare Image Transformations, when enabled
 *                        (needs a custom domain; off on *.pages.dev)
 * - anything else     -> the stored 800 px thumbnail + full file
 */

const MEDIA_CDN = process.env.NEXT_PUBLIC_MEDIA_CDN;
/** "/files" on Pages. Set NEXT_PUBLIC_IMAGE_RESIZING=on only after adding a custom domain. */
const RESIZING = process.env.NEXT_PUBLIC_IMAGE_RESIZING === "on";

export const RESPONSIVE_WIDTHS = [400, 640, 960, 1280, 1600, 2048, 2560];

export interface ImageSource {
  src: string;
  srcSet?: string;
}

const CLOUDINARY = /^(https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)(.+)$/;

function cloudinary(url: string, w: number) {
  const m = url.match(CLOUDINARY);
  return m ? `${m[1]}f_auto,q_auto:good,c_limit,w_${w}/${m[2]}` : url;
}

function cloudflare(url: string, w: number) {
  const opts = `width=${w},quality=82,format=auto,fit=scale-down,metadata=none`;
  // Relative links ("/files/...") are resized by the site's own zone.
  if (url.startsWith("/")) return `/cdn-cgi/image/${opts}${url}`;
  const path = url.slice((MEDIA_CDN as string).length).replace(/^\//, "");
  return `${MEDIA_CDN}/cdn-cgi/image/${opts}/${path}`;
}

/** Single optimised URL at a given width (for CSS backgrounds or one-off images). */
export function optimizedUrl(url: string, width = 1600): string {
  if (!url) return url;
  if (CLOUDINARY.test(url)) return cloudinary(url, width);
  if (RESIZING && MEDIA_CDN && url.startsWith(MEDIA_CDN)) return cloudflare(url, width);
  return url;
}

export function imageSources(
  url: string,
  opts: { thumbUrl?: string; width?: number; height?: number; fallbackWidth?: number } = {}
): ImageSource {
  if (!url) return { src: url };
  const max = opts.width ?? 2560;
  const widths = RESPONSIVE_WIDTHS.filter((w) => w <= max);
  if (!widths.length || widths[widths.length - 1] < max) widths.push(Math.min(max, 2560));
  const fallback = Math.min(opts.fallbackWidth ?? 1280, max);

  if (CLOUDINARY.test(url)) {
    return {
      src: cloudinary(url, fallback),
      srcSet: widths.map((w) => `${cloudinary(url, w)} ${w}w`).join(", "),
    };
  }
  if (RESIZING && MEDIA_CDN && url.startsWith(MEDIA_CDN)) {
    return {
      src: cloudflare(url, fallback),
      srcSet: widths.map((w) => `${cloudflare(url, w)} ${w}w`).join(", "),
    };
  }
  if (opts.thumbUrl && opts.width && opts.height) {
    // The thumbnail's long edge is 800 px, so a portrait thumb is narrower than 800.
    const thumbW = Math.round(opts.width * Math.min(1, 800 / Math.max(opts.width, opts.height)));
    return {
      src: url,
      srcSet: `${opts.thumbUrl} ${thumbW}w, ${url} ${opts.width}w`,
    };
  }
  return { src: url };
}
