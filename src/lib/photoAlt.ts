import { getSlotCategory } from "@/lib/store";
import type { GallerySlot } from "@/lib/types";

/**
 * What each original photo shows, for screen readers. Matched by file name, not by spot, so when
 * the owner replaces a photo its old description goes with it.
 */
const DESCRIPTIONS: Record<string, string> = {
  unnamed_15_eccaxl: "Orange and pink sunset over the sea, with a palm tree, a spreading tree and a parked car in silhouette",
  unnamed_14_nekv3r: "A single spreading tree on a wide green lawn under a blue sky",
  unnamed_20_lztq7t: "Blue swimming pool with a red slide, surrounded by tall coconut palms",
  unnamed_21_eyhdf2: "Guest room with a double bed, a wall mirror and a dark tiled floor",
  unnamed_19_el5qvg: "Four skewers of spiced meat grilling over glowing charcoal",
  unnamed_22_crda8n: "Guests sitting together at night under coconut palms hung with string lights",
};

/** Works with the original or a resized address of the photo. */
export function describePhoto(url: string | undefined, fallback: string): string {
  const file = url?.split("/").pop()?.replace(/\.\w+$/, "") ?? "";
  return DESCRIPTIONS[file] ?? fallback;
}

export const photoAlt = (slot: GallerySlot) =>
  describePhoto(slot.url, `${getSlotCategory(slot)} at Saanj Agro Tourism Resort`);
