"use client";

import { useState } from "react";
import { imageSources } from "@/lib/mediaUrl";

interface SmartImageProps {
  src: string;
  thumbUrl?: string;
  /** Natural size of the stored file, used for the srcset and to avoid layout shift. */
  width?: number;
  height?: number;
  /** How wide the image shows on screen, e.g. "(min-width: 1024px) 33vw, 50vw". */
  sizes: string;
  alt: string;
  className?: string;
  /** Above-the-fold images: load eagerly with high priority. */
  priority?: boolean;
}

/**
 * Responsive <img>: right size per screen, AVIF/WebP/JPEG chosen by the CDN,
 * lazy-loaded below the fold. If a resized version fails to load (for example
 * transformations not enabled yet), it falls back to the original file.
 */
export default function SmartImage({
  src,
  thumbUrl,
  width,
  height,
  sizes,
  alt,
  className,
  priority,
}: SmartImageProps) {
  const [failed, setFailed] = useState(false);
  const sources = failed ? { src } : imageSources(src, { thumbUrl, width, height });

  return (
    <img
      src={sources.src}
      srcSet={sources.srcSet}
      sizes={sources.srcSet ? sizes : undefined}
      width={width}
      height={height}
      alt={alt}
      loading={priority ? "eager" : "lazy"}
      decoding="async"
      fetchPriority={priority ? "high" : "auto"}
      onError={() => !failed && sources.src !== src && setFailed(true)}
      className={className}
    />
  );
}
