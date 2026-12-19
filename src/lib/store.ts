import type {
  Booking,
  GalleryCategory,
  GallerySlot,
  PackageRate,
  SaanjDatabase,
} from "./types";
import { DEFAULT_GALLERY_CATEGORIES } from "./types";

const DEMO_STORAGE_KEY = "saanj_agro_demo_db_v3";

export const INITIAL_DB: SaanjDatabase = {
  autoSync: true,
  lastSyncedAt: new Date().toISOString(),
  packages: [
    {
      id: "day",
      name: "Full Day Picnic",
      subtitle: "9:00 AM - 6:00 PM",
      badge: "9:00 AM - 6:00 PM",
      weekdayTariff: 650,
      weekendTariff: 650,
      adultBase: 650,
      childBase: 650,
      acAddon: 0,
      mealAddon: 0,
      weekendSurgeEnabled: false,
      weekendSurgePercent: 0,
      inclusions: [
        "Wood-Stove Chulha Meals",
        "Veg & Non-Veg Lunch",
        "Breakfast & Hi-Tea",
        "Swimming Pool",
        "Rain Dance",
      ],
      capacityNote: "Slot: 9:00 AM - 6:00 PM",
    },
    {
      id: "overnight",
      name: "24 Hours Stay",
      subtitle: "4 Persons in AC Room",
      badge: "Boisar Pickup & Drop Included",
      weekdayTariff: 2199,
      weekendTariff: 2199,
      adultBase: 2199,
      childBase: 2199,
      acAddon: 0,
      mealAddon: 0,
      weekendSurgeEnabled: false,
      weekendSurgePercent: 0,
      inclusions: [
        "Pickup & Drop (Boisar Stn)",
        "Veg & Non-Veg Dinner (Seafood)",
        "Veg & Non-Veg Lunch",
        "Breakfast & Hi-Tea",
        "Swimming Pool & Rain Dance",
        "Camp Fire & AC Room",
      ],
      capacityNote: "4 Persons in AC Room",
    },
  ],
  gallerySlots: [
    {
      id: "slot-01",
      category: "Farm & Nature",
      slotCode: "SLOT 01",
      label: "Hero Full-Bleed Dusk",
      ratio: "16:9 Banner",
      placement: "Hero Primary",
      filename: "saanj_dusk_cottages_pool.webp",
      resolution: "3840 × 2160 px • Original",
      format: "WebP 100% Q",
      url: "https://res.cloudinary.com/db7h39kx9/image/upload/v1796128064/unnamed_15_eccaxl.webp",
    },
    {
      id: "slot-02",
      category: "Farm & Nature",
      slotCode: "SLOT 02",
      label: "PiP Inset Chulha Chai",
      ratio: "1:1 Square",
      placement: "Front Overlay Inset",
      filename: "saanj_inset_detail.webp",
      resolution: "1200 × 1200 px • Original",
      format: "WebP 100% Q",
      url: "https://res.cloudinary.com/db7h39kx9/image/upload/v1796128065/unnamed_14_nekv3r.webp",
    },
    {
      id: "slot-03",
      category: "Pool & Activities",
      slotCode: "SLOT 03",
      label: "Pool & Rain Dance",
      ratio: "4:3 Ratio",
      placement: "Activity Grid #1",
      filename: "agro_pool_activities_joy.webp",
      resolution: "2400 × 1800 px • Original",
      format: "WebP 100% Q",
      url: "https://res.cloudinary.com/db7h39kx9/image/upload/v1796150204/unnamed_20_lztq7t.webp",
    },
    {
      id: "slot-04",
      category: "Cottages",
      slotCode: "SLOT 04",
      label: "Rustic AC Cottages",
      ratio: "4:3 Ratio",
      placement: "Room Details",
      filename: "cottage_bedroom_interior.webp",
      resolution: "2400 × 1800 px • Original",
      format: "WebP 100% Q",
      url: "https://res.cloudinary.com/db7h39kx9/image/upload/v1796150285/unnamed_21_eyhdf2.webp",
    },
    {
      id: "slot-05",
      category: "Food",
      slotCode: "SLOT 05",
      label: "Chulha Kitchen & Bhakri",
      ratio: "4:3 Ratio",
      placement: "Dining Section",
      filename: "chulha_bhakri_authentic.webp",
      resolution: "2400 × 1800 px • Original",
      format: "WebP 100% Q",
      url: "https://res.cloudinary.com/db7h39kx9/image/upload/v1796128064/unnamed_19_el5qvg.webp",
    },
    {
      id: "slot-06",
      category: "Evenings",
      slotCode: "SLOT 06",
      label: "Twilight Bonfire & Walks",
      ratio: "4:3 Ratio",
      placement: "Evening Section",
      filename: "twilight_bonfire_night.webp",
      resolution: "2400 × 1800 px • Original",
      format: "WebP 100% Q",
      url: "https://res.cloudinary.com/db7h39kx9/image/upload/v1796150332/unnamed_22_crda8n.webp",
    },
  ],
  cottages: [
    {
      id: "room-01",
      name: "Room 01",
      subtitle: "AC Cottage • Double Bed",
      isAC: true,
      maxPax: 4,
      status: "Occupied",
    },
    {
      id: "room-02",
      name: "Room 02",
      subtitle: "AC Cottage • Garden View",
      isAC: true,
      maxPax: 4,
      status: "Occupied",
    },
    {
      id: "room-03",
      name: "Room 03",
      subtitle: "AC Family Room • 6 Pax",
      isAC: true,
      maxPax: 6,
      status: "Occupied",
    },
    {
      id: "room-04",
      name: "Room 04",
      subtitle: "AC Cottage",
      isAC: true,
      maxPax: 4,
      status: "Cleaned",
    },
    {
      id: "room-05",
      name: "Room 05",
      subtitle: "AC Room",
      isAC: true,
      maxPax: 4,
      status: "Vacant",
    },
    {
      id: "room-06",
      name: "Room 06",
      subtitle: "AC Room",
      isAC: true,
      maxPax: 4,
      status: "Vacant",
    },
    {
      id: "room-07",
      name: "Room 07",
      subtitle: "AC Room",
      isAC: true,
      maxPax: 4,
      status: "Vacant",
    },
    {
      id: "room-08",
      name: "Room 08",
      subtitle: "AC Room",
      isAC: true,
      maxPax: 4,
      status: "Vacant",
    },
  ],
  // Real bookings live in the database (D1). No sample data.
  bookings: [],
  kitchen: {
    shiftPrepared: false,
    lastPrintedAt: null,
    chefInCharge: "Shanti Kaki • Hearth 01 & 02 Active",
  },
};

/** Category for a photo, falling back to the default for older saved data. */
export function getSlotCategory(slot: GallerySlot): GalleryCategory {
  return (
    slot.category ??
    INITIAL_DB.gallerySlots.find((s) => s.id === slot.id)?.category ??
    "Farm & Nature"
  );
}

/**
 * The category list to show: the saved one, or the defaults. Any category still used by an
 * item but missing from the list is added at the end, so no photo ever disappears from a filter.
 */
export function resolveCategories(saved: string[] | undefined, items: GallerySlot[]): string[] {
  const list = saved?.length ? [...saved] : [...DEFAULT_GALLERY_CATEGORIES];
  for (const item of items) {
    const c = getSlotCategory(item);
    if (!list.includes(c)) list.push(c);
  }
  return list;
}

export function readDb(): SaanjDatabase {
  if (typeof window === "undefined") {
    return INITIAL_DB;
  }
  try {
    const raw = window.localStorage.getItem(DEMO_STORAGE_KEY);
    if (!raw) return INITIAL_DB;
    return JSON.parse(raw) as SaanjDatabase;
  } catch {
    return INITIAL_DB;
  }
}

export function writeDb(db: SaanjDatabase): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(db));
  } catch {
    // Ignore quota errors in demo mode
  }
}

export function updatePackagesAndGallery(payload: {
  packages?: PackageRate[];
  gallerySlots?: GallerySlot[];
  galleryCategories?: string[];
  autoSync?: boolean;
}): SaanjDatabase {
  const db = readDb();
  const next: SaanjDatabase = {
    ...db,
    packages: payload.packages ?? db.packages,
    gallerySlots: payload.gallerySlots ?? db.gallerySlots,
    galleryCategories: payload.galleryCategories ?? db.galleryCategories,
    autoSync:
      typeof payload.autoSync === "boolean" ? payload.autoSync : db.autoSync,
    lastSyncedAt: new Date().toISOString(),
  };
  writeDb(next);
  return next;
}

export function addBooking(
  booking: Omit<Booking, "id" | "ref" | "createdAt">
): Booking {
  const db = readDb();
  const nextNum = 8925 + db.bookings.length;
  const newBooking: Booking = {
    ...booking,
    id: `bk-${Date.now()}`,
    ref: `SJ-${nextNum}`,
    createdAt: new Date().toISOString(),
  };
  writeDb({ ...db, bookings: [newBooking, ...db.bookings] });
  return newBooking;
}

export function updateBooking(
  id: string,
  patch: Partial<Booking>
): Booking | null {
  const db = readDb();
  const idx = db.bookings.findIndex((b) => b.id === id);
  if (idx === -1) return null;
  const updated = { ...db.bookings[idx], ...patch };
  updated.balanceAmount = Math.max(0, updated.totalAmount - updated.paidAmount);
  const bookings = [...db.bookings];
  bookings[idx] = updated;
  writeDb({ ...db, bookings });
  return updated;
}

export function deleteBooking(id: string): boolean {
  const db = readDb();
  const bookings = db.bookings.filter((b) => b.id !== id);
  if (bookings.length === db.bookings.length) return false;
  writeDb({ ...db, bookings });
  return true;
}
