import type { PackageRate } from "./types";

/** Package prices for the public website, as saved by the owner. null in the demo or before the first save. */
export async function fetchPublicPackages(): Promise<PackageRate[] | null> {
  const api = process.env.NEXT_PUBLIC_MEDIA_API;
  if (!api) return null;
  try {
    const res = await fetch(`${api}/packages`);
    if (!res.ok) return null;
    const d = (await res.json()) as { packages: PackageRate[] | null };
    return d.packages?.length ? d.packages : null;
  } catch {
    return null;
  }
}
