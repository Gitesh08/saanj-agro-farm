import type { Metadata } from "next";

/**
 * The live address. Link previews and search engines need full https:// links, so this comes
 * from NEXT_PUBLIC_SITE_URL (set in .env.production.local, and in the build variables on Cloudflare). The build checks it is set.
 */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");

export const SITE_NAME = "Saanj Agro Tourism Resort";

export const SITE_DESCRIPTION =
  "A family-run agro resort in Nandgaon, Palghar: day picnics, AC farm stays, a pool and home-cooked chulha meals, two minutes from Nandgaon Beach.";

/** 1200 × 630, under 300 KB so WhatsApp shows the large preview. */
export const SHARE_IMAGE = {
  url: "/og/saanj-share.jpg",
  width: 1200,
  height: 630,
  type: "image/jpeg",
  alt: "The pool and coconut palms at Saanj Agro Tourism Resort, Nandgaon, Palghar",
};

/**
 * Everything a page needs for good link previews on every app: Open Graph (WhatsApp, Facebook,
 * LinkedIn, Telegram, Discord, Slack, iMessage), Twitter/X cards, and a canonical address.
 * Each page passes its own path so the preview links to that page.
 */
export function pageMetadata({
  title,
  description = SITE_DESCRIPTION,
  path,
}: {
  /** Full title shown in the preview. */
  title: string;
  description?: string;
  path: string;
}): Metadata {
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      url: path,
      siteName: SITE_NAME,
      locale: "en_IN",
      title,
      description,
      images: [SHARE_IMAGE],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [{ url: SHARE_IMAGE.url, alt: SHARE_IMAGE.alt }],
    },
  };
}
