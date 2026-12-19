/**
 * Bookings and package prices, stored in D1.
 *
 * Every write bumps one shared "version" number in the same transaction. Admin screens check that
 * number every few seconds and reload when it changes, which keeps all devices in step.
 */
import type { Env } from "./env";
import { json } from "./http";

const MAX_BODY = 32 * 1024;
const MAX_TEXT = 500;
const FIRST_REF = 1001;

const PACKAGE_IDS = new Set(["day", "overnight", "couple", "buyout"]);
const STATUSES = new Set(["Confirmed", "Checked-In", "Due Today", "Pending", "Checked-Out", "Void"]);
const MEAL_PLANS = new Set(["veg", "mixed"]);
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^\d{2}:\d{2}$/;

/* ---------- helpers ---------- */

class BadInput extends Error {}

async function readBody(request: Request): Promise<Record<string, unknown>> {
  const text = await request.text();
  if (text.length > MAX_BODY) throw new BadInput("Too much data.");
  try {
    const body = JSON.parse(text);
    if (body && typeof body === "object" && !Array.isArray(body)) return body;
  } catch {
    /* fall through */
  }
  throw new BadInput("Invalid data.");
}

function str(v: unknown, name: string, opts: { required?: boolean; clearable?: boolean; pattern?: RegExp; oneOf?: Set<string> } = {}) {
  // Editing a booking: an emptied field is really erased, not left as it was.
  if (v === "" && opts.clearable) return "";
  if (v === undefined || v === null || v === "") {
    if (opts.required) throw new BadInput(`${name} is missing.`);
    return undefined;
  }
  if (typeof v !== "string") throw new BadInput(`${name} must be text.`);
  const s = v.trim().slice(0, MAX_TEXT);
  if (opts.pattern && !opts.pattern.test(s)) throw new BadInput(`${name} is not valid.`);
  if (opts.oneOf && !opts.oneOf.has(s)) throw new BadInput(`${name} is not valid.`);
  return s;
}

function num(v: unknown, name: string, max = 10_000_000) {
  if (v === undefined || v === null || v === "") return undefined;
  const n = typeof v === "number" ? v : Number(v);
  if (!Number.isFinite(n) || n < 0 || n > max) throw new BadInput(`${name} is not a valid number.`);
  return Math.round(n * 100) / 100;
}

function bool(v: unknown) {
  return v === undefined ? undefined : Boolean(v);
}

const drop = <T extends Record<string, unknown>>(o: T) =>
  Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as T;

/** Keeps only known booking fields, with checked types. `partial` allows missing required fields. */
function cleanBooking(input: Record<string, unknown>, partial: boolean) {
  const req = !partial;
  const clearable = partial;
  const cottageIds = input.cottageIds;
  if (cottageIds !== undefined && (!Array.isArray(cottageIds) || cottageIds.length > 30 || cottageIds.some((c) => typeof c !== "string" || c.length > 60))) {
    throw new BadInput("Rooms are not valid.");
  }
  return drop({
    source: str(input.source, "Source"),
    guestName: str(input.guestName, "Guest name", { required: req }),
    phone: str(input.phone, "Phone", { clearable }),
    email: str(input.email, "Email", { clearable }),
    city: str(input.city, "City", { clearable }),
    packageId: str(input.packageId, "Package", { required: req, oneOf: PACKAGE_IDS }),
    packageName: str(input.packageName, "Package name"),
    cottageId: str(input.cottageId, "Room"),
    cottageIds: cottageIds as string[] | undefined,
    cottageName: str(input.cottageName, "Room name"),
    isAC: bool(input.isAC),
    checkIn: str(input.checkIn, "Check-in date", { required: req, pattern: DATE }),
    checkOut: str(input.checkOut, "Check-out date", { required: req, pattern: DATE }),
    checkInTime: str(input.checkInTime, "Check-in time", { pattern: TIME }),
    checkOutTime: str(input.checkOutTime, "Check-out time", { pattern: TIME }),
    nights: num(input.nights, "Nights", 365),
    adults: num(input.adults, "Adults", 500),
    children: num(input.children, "Children", 500),
    mealPlan: str(input.mealPlan, "Meal plan", { oneOf: MEAL_PLANS }),
    vegCount: num(input.vegCount, "Veg count", 1000),
    nonVegCount: num(input.nonVegCount, "Non-veg count", 1000),
    mealLabel: str(input.mealLabel, "Meal label"),
    dietaryNotes: str(input.dietaryNotes, "Notes", { clearable }),
    totalAmount: num(input.totalAmount, "Total"),
    paidAmount: num(input.paidAmount, "Paid"),
    paymentMethod: str(input.paymentMethod, "Payment method"),
    paymentRef: str(input.paymentRef, "Payment reference", { clearable }),
    status: str(input.status, "Status", { required: req, oneOf: STATUSES }),
    idVerified: bool(input.idVerified),
    idType: str(input.idType, "ID type"),
    idNumber: str(input.idNumber, "ID number", { clearable }),
  });
}

function withBalance(b: Record<string, unknown>): Record<string, unknown> & { totalAmount: number; paidAmount: number; balanceAmount: number } {
  const total = Number(b.totalAmount ?? 0);
  const paid = Number(b.paidAmount ?? 0);
  return { ...b, totalAmount: total, paidAmount: paid, balanceAmount: Math.max(0, total - paid) };
}

/**
 * Records when a guest was really marked in and out. Set here, never by the browser. Moving a
 * booking back (Undo) clears the later time and keeps the first check-in time.
 */
function withStayTimes<T extends Record<string, unknown>>(next: T, before: Record<string, unknown> | null, now: number): T {
  if (before?.status === next.status) return next;
  const { checkedInAt, checkedOutAt: _old, ...rest } = next;
  const time = new Date(now).toISOString();
  if (next.status === "Checked-In") {
    return { ...rest, checkedInAt: (before?.status === "Checked-Out" && checkedInAt) || time } as unknown as T;
  }
  if (next.status === "Checked-Out") return { ...rest, ...(checkedInAt ? { checkedInAt } : {}), checkedOutAt: time } as unknown as T;
  return rest as unknown as T;
}

const bumpVersion = (env: Env, now: number) =>
  env.DB.prepare(
    `INSERT INTO app_setting (key, value, updated_at) VALUES ('version', '1', ?1)
     ON CONFLICT(key) DO UPDATE SET value = CAST(value AS INTEGER) + 1, updated_at = ?1
     RETURNING CAST(value AS INTEGER) AS version`
  ).bind(now);

export async function getVersion(env: Env) {
  const row = await env.DB.prepare("SELECT CAST(value AS INTEGER) AS v FROM app_setting WHERE key = 'version'").first<{ v: number }>();
  return row?.v ?? 0;
}

async function getPackages(env: Env) {
  const row = await env.DB.prepare("SELECT value FROM app_setting WHERE key = 'packages'").first<{ value: string }>();
  return row ? (JSON.parse(row.value) as unknown[]) : null;
}

function fail(err: unknown) {
  if (err instanceof BadInput) return json({ error: err.message }, 400);
  throw err;
}

/* ---------- public ---------- */

/** GET /api/packages: prices for the website. null until the owner saves them once. */
export async function publicPackages(env: Env) {
  return json({ packages: await getPackages(env) }, 200, { "Cache-Control": "public, max-age=30" });
}

/* ---------- admin ---------- */

/** GET /api/admin/sync: just the version number, checked every few seconds. */
export async function sync(env: Env) {
  return json({ version: await getVersion(env) });
}

/** GET /api/admin/data: everything the admin screens need. */
export async function getData(env: Env) {
  // Read the version first: if a write lands in between, the next check simply reloads again.
  const version = await getVersion(env);
  const { results } = await env.DB.prepare(
    "SELECT data FROM booking ORDER BY check_in DESC, created_at DESC"
  ).all<{ data: string }>();
  return json({
    version,
    bookings: results.map((r) => JSON.parse(r.data)),
    packages: await getPackages(env),
  });
}

export async function createBooking(request: Request, env: Env) {
  try {
    const fields = cleanBooking(await readBody(request), false);
    const now = Date.now();
    const counter = await env.DB.prepare(
      `INSERT INTO app_setting (key, value, updated_at) VALUES ('booking_ref', ?1, ?2)
       ON CONFLICT(key) DO UPDATE SET value = CAST(value AS INTEGER) + 1, updated_at = ?2
       RETURNING CAST(value AS INTEGER) AS n`
    ).bind(String(FIRST_REF), now).first<{ n: number }>();
    const id = `bk-${crypto.randomUUID()}`;
    const booking = withStayTimes(
      withBalance({ ...fields, id, ref: `SJ-${counter!.n}`, createdAt: new Date(now).toISOString() }),
      null,
      now
    );
    const [, bumped] = await env.DB.batch<{ version: number }>([
      env.DB.prepare(
        "INSERT INTO booking (id, ref, check_in, status, data, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)"
      ).bind(id, booking.ref, fields.checkIn, fields.status, JSON.stringify(booking), now, now),
      bumpVersion(env, now),
    ]);
    return { res: json({ booking, version: bumped.results[0].version }, 201), id, ref: booking.ref as string };
  } catch (err) {
    return { res: fail(err) };
  }
}

export async function updateBooking(request: Request, env: Env, id: string) {
  try {
    const patch = cleanBooking(await readBody(request), true);
    const row = await env.DB.prepare("SELECT data FROM booking WHERE id = ?").bind(id).first<{ data: string }>();
    if (!row) return { res: json({ error: "This booking no longer exists. It may have been deleted on another device." }, 404) };
    const current = JSON.parse(row.data) as Record<string, unknown>;
    // id, ref and createdAt never change.
    const now = Date.now();
    const booking = withStayTimes(
      withBalance({ ...current, ...patch, id: current.id, ref: current.ref, createdAt: current.createdAt }),
      current,
      now
    );
    const [, bumped] = await env.DB.batch<{ version: number }>([
      env.DB.prepare("UPDATE booking SET check_in = ?, status = ?, data = ?, updated_at = ? WHERE id = ?")
        .bind(booking.checkIn, booking.status, JSON.stringify(booking), now, id),
      bumpVersion(env, now),
    ]);
    return { res: json({ booking, version: bumped.results[0].version }), ref: booking.ref as string };
  } catch (err) {
    return { res: fail(err) };
  }
}

export async function deleteBooking(env: Env, id: string) {
  const row = await env.DB.prepare("SELECT ref FROM booking WHERE id = ?").bind(id).first<{ ref: string }>();
  if (!row) return { res: json({ ok: true, version: await getVersion(env) }) };
  const now = Date.now();
  const [, bumped] = await env.DB.batch<{ version: number }>([
    env.DB.prepare("DELETE FROM booking WHERE id = ?").bind(id),
    bumpVersion(env, now),
  ]);
  return { res: json({ ok: true, version: bumped.results[0].version }), ref: row.ref };
}

function cleanPackage(p: unknown) {
  if (!p || typeof p !== "object") throw new BadInput("Invalid package.");
  const i = p as Record<string, unknown>;
  const inclusions = i.inclusions;
  if (inclusions !== undefined && (!Array.isArray(inclusions) || inclusions.length > 30 || inclusions.some((x) => typeof x !== "string"))) {
    throw new BadInput("Inclusions are not valid.");
  }
  return drop({
    id: str(i.id, "Package", { required: true, oneOf: PACKAGE_IDS }),
    name: str(i.name, "Package name", { required: true }),
    subtitle: str(i.subtitle, "Subtitle") ?? "",
    badge: str(i.badge, "Badge") ?? "",
    weekdayTariff: num(i.weekdayTariff, "Weekday price") ?? 0,
    weekendTariff: num(i.weekendTariff, "Weekend price") ?? 0,
    adultBase: num(i.adultBase, "Adult price") ?? 0,
    childBase: num(i.childBase, "Child price") ?? 0,
    acAddon: num(i.acAddon, "AC add-on") ?? 0,
    mealAddon: num(i.mealAddon, "Meal add-on") ?? 0,
    weekendSurgeEnabled: Boolean(i.weekendSurgeEnabled),
    weekendSurgePercent: num(i.weekendSurgePercent, "Weekend surge", 500) ?? 0,
    inclusions: ((inclusions as string[] | undefined) ?? []).map((x) => x.slice(0, MAX_TEXT)),
    capacityNote: str(i.capacityNote, "Capacity note") ?? "",
  });
}

export async function savePackages(request: Request, env: Env) {
  try {
    const body = await readBody(request);
    if (!Array.isArray(body.packages) || body.packages.length === 0 || body.packages.length > 10) {
      throw new BadInput("Invalid packages.");
    }
    const packages = body.packages.map(cleanPackage);
    if (new Set(packages.map((p) => p.id)).size !== packages.length) throw new BadInput("Duplicate packages.");
    const now = Date.now();
    const [, bumped] = await env.DB.batch<{ version: number }>([
      env.DB.prepare(
        `INSERT INTO app_setting (key, value, updated_at) VALUES ('packages', ?1, ?2)
         ON CONFLICT(key) DO UPDATE SET value = ?1, updated_at = ?2`
      ).bind(JSON.stringify(packages), now),
      bumpVersion(env, now),
    ]);
    return { res: json({ packages, version: bumped.results[0].version }), ok: true };
  } catch (err) {
    return { res: fail(err) };
  }
}
