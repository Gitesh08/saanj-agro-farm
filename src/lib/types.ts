export type PackageId = "day" | "overnight" | "couple" | "buyout";

export type MealPlan = "veg" | "mixed";

export type BookingStatus =
  | "Confirmed"
  | "Checked-In"
  | "Due Today"
  | "Pending"
  | "Checked-Out"
  | "Void";

export interface PackageRate {
  id: PackageId;
  name: string;
  subtitle: string;
  badge: string;
  weekdayTariff: number;
  weekendTariff: number;
  adultBase: number;
  childBase: number;
  acAddon: number;
  mealAddon: number;
  weekendSurgeEnabled: boolean;
  weekendSurgePercent: number;
  inclusions: string[];
  capacityNote: string;
}

/** Starting categories. The owner can rename, add and remove them in the admin. */
export const DEFAULT_GALLERY_CATEGORIES = [
  "Cottages",
  "Food",
  "Pool & Activities",
  "Farm & Nature",
  "Evenings",
  "Events",
];

export const CATEGORY_LIMITS = { max: 12, maxName: 30 } as const;

export type GalleryCategory = string;

export type MediaKind = "image" | "video";

/** One item in the website media library (max MEDIA_LIMITS.maxItems). */
export interface GallerySlot {
  id: string;
  /** Tag used to filter photos on the public gallery. */
  category?: GalleryCategory;
  /** Defaults to "image" for older saved data. */
  kind?: MediaKind;
  /** Full-size file: R2/CDN URL, Cloudinary URL, or "idb:<key>" in demo mode. */
  url: string;
  /** ~800 px version for grids, made at upload. */
  thumbUrl?: string;
  /** Poster frame for videos. */
  posterUrl?: string;
  /** Size before browser compression. */
  originalBytes?: number;
  filename: string;
  sizeBytes?: number;
  width?: number;
  height?: number;
  durationSec?: number;
  createdAt?: string;
  /** Set only on the fixed homepage spots, which can be replaced but not deleted. */
  slotCode?: string;
  placement?: string;
  label?: string;
  ratio?: string;
  resolution?: string;
  format?: string;
}

export interface Cottage {
  id: string;
  name: string;
  subtitle: string;
  isAC: boolean;
  maxPax: number;
  status: "Occupied" | "Vacant" | "Cleaned" | "Maintenance";
}

export interface Booking {
  id: string;
  ref: string;
  source: string;
  guestName: string;
  phone: string;
  email: string;
  city: string;
  packageId: PackageId;
  packageName: string;
  cottageId: string;
  cottageIds?: string[];
  cottageName: string;
  isAC: boolean;
  checkIn: string; // YYYY-MM-DD
  checkOut: string; // YYYY-MM-DD
  checkInTime?: string; // HH:MM (24h)
  checkOutTime?: string; // HH:MM (24h)
  nights: number;
  adults: number;
  children: number;
  mealPlan: MealPlan;
  vegCount?: number;
  nonVegCount?: number;
  mealLabel: string;
  dietaryNotes?: string;
  totalAmount: number;
  paidAmount: number;
  balanceAmount: number;
  paymentMethod: string;
  paymentRef: string;
  status: BookingStatus;
  idVerified: boolean;
  idType?: string;
  idNumber?: string;
  idFrontUrl?: string;
  idBackUrl?: string;
  createdAt: string;
  /** When the guest was really marked in and out (ISO time, set by the server). */
  checkedInAt?: string;
  checkedOutAt?: string;
}

export interface KitchenShiftState {
  shiftPrepared: boolean;
  lastPrintedAt: string | null;
  chefInCharge: string;
}

export interface SaanjDatabase {
  autoSync: boolean;
  lastSyncedAt: string;
  packages: PackageRate[];
  gallerySlots: GallerySlot[];
  /** Gallery categories in display order. Missing in older saved data. */
  galleryCategories?: string[];
  cottages: Cottage[];
  bookings: Booking[];
  kitchen: KitchenShiftState;
}
