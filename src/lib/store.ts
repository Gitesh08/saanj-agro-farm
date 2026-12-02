import fs from "fs";
import path from "path";
import type { Booking, GallerySlot, PackageRate, SaanjDatabase } from "./types";

const DB_PATH = path.join(process.cwd(), "data", "saanj-db.json");

const INITIAL_DB: SaanjDatabase = {
  autoSync: true,
  lastSyncedAt: new Date().toISOString(),
  packages: [
    {
      id: "day",
      name: "One-Day Agro Picnic",
      subtitle: "Day Visit Plan",
      badge: "Slot: 9 AM - 6 PM",
      weekdayTariff: 1200,
      weekendTariff: 1500,
      adultBase: 1100,
      childBase: 650,
      acAddon: 0,
      mealAddon: 150,
      weekendSurgeEnabled: true,
      weekendSurgePercent: 15,
      inclusions: ["Breakfast", "Chulha Lunch", "Pool Access", "Evening Tea"],
      capacityNote: "Slot: 9 AM - 6 PM",
    },
    {
      id: "overnight",
      name: "Overnight Farm Stay",
      subtitle: "Cottage Room Folio",
      badge: "Capacity: 4 Units",
      weekdayTariff: 4800,
      weekendTariff: 5700,
      adultBase: 2400,
      childBase: 1400,
      acAddon: 300,
      mealAddon: 150,
      weekendSurgeEnabled: true,
      weekendSurgePercent: 15,
      inclusions: ["All Meals", "AC/Non-AC Cottage", "Pool & Rain Dance", "Morning Poha"],
      capacityNote: "Capacity: 4 Units",
    },
    {
      id: "couple",
      name: "Couple Dusk Escape",
      subtitle: "Romantic Verandah",
      badge: "Limited: 2 Suites",
      weekdayTariff: 4200,
      weekendTariff: 5600,
      adultBase: 2800,
      childBase: 1400,
      acAddon: 300,
      mealAddon: 150,
      weekendSurgeEnabled: false,
      weekendSurgePercent: 0,
      inclusions: ["Private Bonfire", "Candlelight Dinner", "Clay Pot Chai", "Late Checkout 12 PM"],
      capacityNote: "Limited: 2 Suites",
    },
    {
      id: "buyout",
      name: "Full Estate Group Plan",
      subtitle: "Group Exclusive (25+ pax)",
      badge: "Requires Host Approval",
      weekdayTariff: 48000,
      weekendTariff: 55000,
      adultBase: 1500,
      childBase: 900,
      acAddon: 0,
      mealAddon: 0,
      weekendSurgeEnabled: false,
      weekendSurgePercent: 0,
      inclusions: [
        "Entire 6-Acre Agro Estate",
        "Private Pool & Rain Dance Access",
        "Dedicated Chulha Kitchen Brigade",
      ],
      capacityNote: "Up to 30 Guests",
    },
  ],
  gallerySlots: [
    {
      id: "slot-01",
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
      subtitle: "Non-AC Eco Cottage",
      isAC: false,
      maxPax: 4,
      status: "Cleaned",
    },
  ],
  bookings: [
    {
      id: "bk-8924",
      ref: "SJ-8924",
      source: "Walk-in Direct",
      guestName: "Ananya Deshmukh",
      phone: "+91 98201 44512",
      email: "ananya.d@gmail.com",
      city: "Borivali, Mumbai, Maharashtra",
      packageId: "overnight",
      packageName: "Overnight Farm Stay",
      cottageId: "cot-04",
      cottageName: "Cottage 04 (Mango Grove)",
      isAC: true,
      checkIn: "2026-12-01",
      checkOut: "2026-12-02",
      nights: 1,
      adults: 2,
      children: 1,
      mealPlan: "mixed",
      mealLabel: "Chicken Chulha",
      totalAmount: 6300,
      paidAmount: 3000,
      balanceAmount: 3300,
      paymentMethod: "UPI / GPay",
      paymentRef: "UPI-9021884",
      status: "Due Today",
      idVerified: true,
      idFrontUrl:
        "https://lh3.googleusercontent.com/aida-public/AB6AXuBrHISczZvC8HMem_IK_EPho9VHYa88BMklq5VFu04Pqq_kBisu3AYFKgaJJWeufg80QNLjrEbmHqcASpQjNP0KV0fd7msYerbat7q3aempdcnw2YXEnHFRMTofaxYwJFVMNQsJfLbNUqFTsiRTlZtguzSnTfAtLYRqMwH67lpzVXwb86-1aiucXYIt6Bjl4cMZoMlYsO9kT6uIzQoXDUj7y36ZD0jBrJ-my3BRV2E",
      idBackUrl:
        "https://lh3.googleusercontent.com/aida-public/AB6AXuC6rvur6j0_NUEhrkvxi8_aY72eCr5UIp8A1TyBR1-Y4r6FBtTBA67bjcLj7Hfa4fRpTyVUz-aV7fe99lXPpLZzxg8RArNethmEJVBSDhNwKbW-74znpNfDAgOZUd1IGsf1sHey7g-BmVGCOxyy3Vaomt803oG-QLxRgZRgqxstFzmBdpXbZC4akvmjTZ-WEMzNcJVbr7jM_vehNQWOM-5QlOWEPtCrKVUkO49ZWvI",
      createdAt: "2026-12-01T08:15:00Z",
    },
    {
      id: "bk-8921",
      ref: "SJ-8921",
      source: "WhatsApp Direct",
      guestName: "Rajesh Sharma",
      phone: "+91 94220 18832",
      email: "rajesh.sharma@yahoo.in",
      city: "Thane West, Maharashtra",
      packageId: "overnight",
      packageName: "Agro Stay (AC)",
      cottageId: "cot-01",
      cottageName: "Cottage 01 (Betel Nut)",
      isAC: true,
      checkIn: "2026-12-01",
      checkOut: "2026-12-03",
      nights: 2,
      adults: 2,
      children: 2,
      mealPlan: "mixed",
      mealLabel: "Veg + Chicken",
      totalAmount: 11400,
      paidAmount: 11400,
      balanceAmount: 0,
      paymentMethod: "Prepaid UPI",
      paymentRef: "UPI-7743102",
      status: "Checked-In",
      idVerified: true,
      createdAt: "2026-11-29T12:00:00Z",
    },
    {
      id: "bk-8920",
      ref: "SJ-8920",
      source: "MakeMyTrip OTA",
      guestName: "Aditi Rao",
      phone: "+91 98811 50029",
      email: "aditi.rao@outlook.com",
      city: "Bandra, Mumbai",
      packageId: "overnight",
      packageName: "Overnight Farm Stay",
      cottageId: "cot-02",
      cottageName: "Cottage 02 (Champa)",
      isAC: true,
      checkIn: "2026-11-30",
      checkOut: "2026-12-02",
      nights: 2,
      adults: 2,
      children: 0,
      mealPlan: "veg",
      mealLabel: "Pure Veg (Jain)",
      dietaryNotes: "2 Jain Meals (No onion / garlic • Cottage 02)",
      totalAmount: 10400,
      paidAmount: 8400,
      balanceAmount: 2000,
      paymentMethod: "Card Advance",
      paymentRef: "MMT-334912",
      status: "Checked-In",
      idVerified: true,
      createdAt: "2026-11-25T09:30:00Z",
    },
    {
      id: "bk-8919",
      ref: "SJ-8919",
      source: "Agro Direct Call",
      guestName: "Snehal Patil",
      phone: "+91 77109 23114",
      email: "snehal.patil@gmail.com",
      city: "Vasai, Palghar",
      packageId: "day",
      packageName: "One-Day Agro Picnic",
      cottageId: "cot-03",
      cottageName: "Cottage 03 (Gulmohar)",
      isAC: false,
      checkIn: "2026-12-01",
      checkOut: "2026-12-01",
      nights: 0,
      adults: 8,
      children: 3,
      mealPlan: "mixed",
      mealLabel: "Rustic Thali Buffet",
      totalAmount: 9900,
      paidAmount: 5000,
      balanceAmount: 4900,
      paymentMethod: "UPI Advance",
      paymentRef: "UPI-552100",
      status: "Due Today",
      idVerified: false,
      createdAt: "2026-11-28T16:40:00Z",
    },
    {
      id: "bk-8917",
      ref: "SJ-8917",
      source: "Website Direct",
      guestName: "Vikram Merchant",
      phone: "+91 98212 77811",
      email: "vikram.m@gmail.com",
      city: "Juhu, Mumbai",
      packageId: "overnight",
      packageName: "Agro Tour Package",
      cottageId: "cot-05",
      cottageName: "Cottage 05 (Tamarind)",
      isAC: true,
      checkIn: "2026-12-01",
      checkOut: "2026-12-04",
      nights: 3,
      adults: 3,
      children: 0,
      mealPlan: "veg",
      mealLabel: "Pure Veg Chulha",
      totalAmount: 16200,
      paidAmount: 16200,
      balanceAmount: 0,
      paymentMethod: "Online Settled",
      paymentRef: "RZP-883421",
      status: "Confirmed",
      idVerified: true,
      createdAt: "2026-11-27T11:20:00Z",
    },
    {
      id: "bk-8916",
      ref: "SJ-8916",
      source: "WhatsApp Direct",
      guestName: "Kulkarni Family",
      phone: "+91 97654 22190",
      email: "pradeep.k@gmail.com",
      city: "Pune, Maharashtra",
      packageId: "overnight",
      packageName: "Family All-Inclusive",
      cottageId: "cot-06",
      cottageName: "Cottage 06 (Banyan Villa)",
      isAC: true,
      checkIn: "2026-12-01",
      checkOut: "2026-12-03",
      nights: 2,
      adults: 3,
      children: 2,
      mealPlan: "veg",
      mealLabel: "Pure Veg Chulha",
      dietaryNotes: "4 Kids Mild Khichdi (Non-spicy • Cottage 06)",
      totalAmount: 16800,
      paidAmount: 16800,
      balanceAmount: 0,
      paymentMethod: "NEFT",
      paymentRef: "NEFT-40129",
      status: "Checked-In",
      idVerified: true,
      createdAt: "2026-11-24T15:10:00Z",
    },
    {
      id: "bk-8915",
      ref: "SJ-8915",
      source: "Website Direct",
      guestName: "Amit & Priya",
      phone: "+91 98330 61240",
      email: "amit.priya@gmail.com",
      city: "Powai, Mumbai",
      packageId: "couple",
      packageName: "Couple Dusk Escape",
      cottageId: "cot-07",
      cottageName: "Cottage 07 (Jasmine)",
      isAC: true,
      checkIn: "2026-12-01",
      checkOut: "2026-12-03",
      nights: 2,
      adults: 2,
      children: 0,
      mealPlan: "mixed",
      mealLabel: "Candlelight Chulha",
      totalAmount: 9200,
      paidAmount: 9200,
      balanceAmount: 0,
      paymentMethod: "Prepaid Card",
      paymentRef: "CRD-99123",
      status: "Confirmed",
      idVerified: true,
      createdAt: "2026-11-26T18:05:00Z",
    },
    {
      id: "bk-8918",
      ref: "SJ-8918",
      source: "Corporate Retainer",
      guestName: "Vikramaditya Mehta",
      phone: "+91 99200 48810",
      email: "v.mehta@desaiholdings.in",
      city: "Worli, Mumbai",
      packageId: "buyout",
      packageName: "Farm Buyout 25+",
      cottageId: "buyout",
      cottageName: "Complete Estate (All 7)",
      isAC: true,
      checkIn: "2026-12-05",
      checkOut: "2026-12-07",
      nights: 2,
      adults: 26,
      children: 4,
      mealPlan: "mixed",
      mealLabel: "Farm-to-Fork Custom",
      totalAmount: 145000,
      paidAmount: 75000,
      balanceAmount: 70000,
      paymentMethod: "Bank Transfer",
      paymentRef: "RTGS-11902",
      status: "Confirmed",
      idVerified: true,
      createdAt: "2026-11-20T10:00:00Z",
    },
  ],
  kitchen: {
    shiftPrepared: false,
    lastPrintedAt: null,
    chefInCharge: "Shanti Kaki • Hearth 01 & 02 Active",
  },
};

let memoryDb: SaanjDatabase | null = null;

function ensureDbFile(): SaanjDatabase {
  if (memoryDb) return memoryDb;

  try {
    if (fs.existsSync(DB_PATH)) {
      const raw = fs.readFileSync(DB_PATH, "utf8");
      memoryDb = JSON.parse(raw) as SaanjDatabase;
      return memoryDb;
    }
  } catch {
    // Fall back to INITIAL_DB below
  }

  memoryDb = structuredClone(INITIAL_DB);
  try {
    const dir = path.dirname(DB_PATH);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(DB_PATH, JSON.stringify(memoryDb, null, 2), "utf8");
  } catch {
    // Read-only / serverless runtime (e.g. Cloudflare Workers): keep in memory
  }
  return memoryDb;
}

export function readDb(): SaanjDatabase {
  return ensureDbFile();
}

export function writeDb(db: SaanjDatabase): void {
  memoryDb = db;
  try {
    const dir = path.dirname(DB_PATH);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), "utf8");
  } catch {
    // Read-only / serverless runtime: in-memory state already updated
  }
}

export function updatePackagesAndGallery(payload: {
  packages?: PackageRate[];
  gallerySlots?: GallerySlot[];
  autoSync?: boolean;
}): SaanjDatabase {
  const db = readDb();
  if (payload.packages) db.packages = payload.packages;
  if (payload.gallerySlots) db.gallerySlots = payload.gallerySlots;
  if (typeof payload.autoSync === "boolean") db.autoSync = payload.autoSync;
  db.lastSyncedAt = new Date().toISOString();
  writeDb(db);
  return db;
}

export function addBooking(booking: Omit<Booking, "id" | "ref" | "createdAt">): Booking {
  const db = readDb();
  const nextNum = 8925 + db.bookings.length;
  const newBooking: Booking = {
    ...booking,
    id: `bk-${Date.now()}`,
    ref: `SJ-${nextNum}`,
    createdAt: new Date().toISOString(),
  };
  db.bookings.unshift(newBooking);
  writeDb(db);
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
  db.bookings[idx] = updated;
  writeDb(db);
  return updated;
}
