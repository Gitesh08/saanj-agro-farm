import type { Metadata, Viewport } from "next";
import "./fonts.css";
import "./globals.css";
import { SHARE_IMAGE, SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/lib/site";
import { preload } from "react-dom";
import { FONT_PRELOADS } from "./fontPreloads";

// Defaults for every page. Each public page adds its own canonical address and preview
// (see pageMetadata in src/lib/site.ts).
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Saanj Agro Tourism Resort | Palghar, Maharashtra",
    template: "%s | Saanj Agro Tourism Resort",
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 },
  },
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    locale: "en_IN",
    images: [SHARE_IMAGE],
  },
  twitter: { card: "summary_large_image", images: [{ url: SHARE_IMAGE.url, alt: SHARE_IMAGE.alt }] },
  icons: {
    icon: [
      { url: "/favicon_io/favicon.ico", sizes: "any" },
      {
        url: "/favicon_io/favicon-16x16.png",
        sizes: "16x16",
        type: "image/png",
      },
      {
        url: "/favicon_io/favicon-32x32.png",
        sizes: "32x32",
        type: "image/png",
      },
      {
        url: "/favicon_io/android-chrome-192x192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        url: "/favicon_io/android-chrome-512x512.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
    shortcut: "/favicon_io/favicon.ico",
    apple: [
      {
        url: "/favicon_io/apple-touch-icon.png",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  },
  manifest: "/favicon_io/site.webmanifest",
};

export const viewport: Viewport = {
  themeColor: "#F7F2EA",
};

// Runs before the first paint. The splash shows once per browser tab session, on the public
// site only: refreshes, later pages and the admin skip it.
const SPLASH_SCRIPT = `(function(){try{var d=document.documentElement;if(location.pathname.indexOf("/admin")===0||sessionStorage.getItem("saanj-splash"))d.classList.add("no-splash");else sessionStorage.setItem("saanj-splash","1")}catch(e){}})()`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  // Our own copies of the fonts (scripts/fonts.mjs), so visitors never connect to Google.
  for (const href of FONT_PRELOADS) preload(href, { as: "font", type: "font/woff2", crossOrigin: "anonymous" });
  return (
    <html lang="en" className="h-full antialiased" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: SPLASH_SCRIPT }} />
      </head>
      <body className="min-h-full flex flex-col font-jakarta bg-warm-khadi-ivory text-roasted-tamarind">
        {/* Splash: CSS only, hides itself after 0.8s and never blocks taps or loading. */}
        <div className="splash" aria-hidden="true">
          {/* eslint-disable-next-line @next/next/no-img-element -- must be plain HTML so it paints before any JS */}
          <img src="/saanj-logo-splash.webp" alt="" width={240} height={240} />
        </div>
        {children}
      </body>
    </html>
  );
}
