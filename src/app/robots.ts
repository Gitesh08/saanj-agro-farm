import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

export const dynamic = "force-static";

// Link-preview bots (WhatsApp, Facebook, X, LinkedIn) need the public pages and the preview
// image. The admin isn't listed here on purpose (this file is public): its pages already send
// "noindex" and sit behind the bot check.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/api/"] }],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
