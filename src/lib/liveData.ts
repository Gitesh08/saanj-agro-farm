"use client";

/**
 * Bookings and package prices for the admin, shared by every admin screen.
 *
 * Live mode: data lives in D1 behind the Worker. Each save goes straight to the database. To keep
 * phone and laptop in step, the open admin asks the Worker for a version number every 4 seconds
 * (only while the tab is visible), and again whenever it comes back into view or back online.
 * When the number changes it reloads. Other tabs in the same browser are told at once.
 *
 * Demo mode (no Worker): the old browser storage in store.ts.
 */
import { useSyncExternalStore } from "react";
import { AUTH_LIVE, ApiError, call } from "./adminApi";
import * as demo from "./store";
import type { Booking, PackageRate } from "./types";

export type BookingInput = Omit<Booking, "id" | "ref" | "createdAt">;

interface LiveState {
  bookings: Booking[];
  packages: PackageRate[];
  loaded: boolean;
  /** Set when the last reload failed (offline, server error). */
  error: string;
}

const POLL_MS = 4000;
const EMPTY: LiveState = { bookings: [], packages: demo.INITIAL_DB.packages, loaded: false, error: "" };

let state: LiveState = EMPTY;
let version = -1;
let pulling: Promise<void> | null = null;
const listeners = new Set<() => void>();
let stopSync: (() => void) | null = null;
let channel: BroadcastChannel | null = null;

function setState(next: Partial<LiveState>) {
  state = { ...state, ...next };
  listeners.forEach((l) => l());
}

function sessionEnded(err: unknown) {
  if (err instanceof ApiError && err.status === 401) {
    window.location.replace("/admin/login");
    return true;
  }
  return false;
}

/* ---------- loading ---------- */

function pull(): Promise<void> {
  if (!AUTH_LIVE) {
    const db = demo.readDb();
    setState({ bookings: db.bookings, packages: db.packages, loaded: true, error: "" });
    return Promise.resolve();
  }
  // One reload at a time; callers share it.
  pulling ??= call<{ version: number; bookings: Booking[]; packages: PackageRate[] | null }>("/admin/data")
    .then((d) => {
      version = d.version;
      setState({
        bookings: d.bookings,
        packages: d.packages?.length ? d.packages : demo.INITIAL_DB.packages,
        loaded: true,
        error: "",
      });
    })
    .catch((err) => {
      if (!sessionEnded(err)) setState({ error: "Can't reach the server. Showing the last loaded data." });
    })
    .finally(() => {
      pulling = null;
    });
  return pulling;
}

async function check() {
  if (!AUTH_LIVE || pulling) return;
  try {
    const { version: v } = await call<{ version: number }>("/admin/sync");
    if (v !== version) await pull();
    else if (state.error) setState({ error: "" });
  } catch (err) {
    if (!sessionEnded(err)) setState({ error: "Can't reach the server. Showing the last loaded data." });
  }
}

function startSync() {
  pull();
  const visible = () => document.visibilityState === "visible";
  const onVisible = () => visible() && check();
  const timer = window.setInterval(onVisible, POLL_MS);
  document.addEventListener("visibilitychange", onVisible);
  window.addEventListener("focus", onVisible);
  window.addEventListener("online", onVisible);
  // Demo mode: another tab changed browser storage.
  const onStorage = () => !AUTH_LIVE && pull();
  window.addEventListener("storage", onStorage);
  if (typeof BroadcastChannel !== "undefined") {
    channel = new BroadcastChannel("saanj-admin-data");
    channel.onmessage = () => pull();
  }
  return () => {
    window.clearInterval(timer);
    document.removeEventListener("visibilitychange", onVisible);
    window.removeEventListener("focus", onVisible);
    window.removeEventListener("online", onVisible);
    window.removeEventListener("storage", onStorage);
    channel?.close();
    channel = null;
  };
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (listeners.size === 1) stopSync = startSync();
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      stopSync?.();
      stopSync = null;
    }
  };
}

/** Bookings and prices, kept up to date across devices. */
export function useLiveData(): LiveState {
  return useSyncExternalStore(subscribe, () => state, () => EMPTY);
}

/** Current bookings without subscribing (for one-off checks such as free rooms). */
export function currentBookings() {
  return state.bookings;
}

/* ---------- saving ---------- */

/** After our own save: take the new version, or reload if another device saved in between. */
function afterWrite(newVersion: number, apply: (bookings: Booking[]) => Booking[]) {
  const missedOther = newVersion !== version + 1;
  version = newVersion;
  setState({ bookings: apply(state.bookings), error: "" });
  if (missedOther) pull();
  channel?.postMessage("changed");
}

function upsert(list: Booking[], b: Booking) {
  return list.some((x) => x.id === b.id) ? list.map((x) => (x.id === b.id ? b : x)) : [b, ...list];
}

function friendly(err: unknown): never {
  if (sessionEnded(err)) throw new Error("Your session ended. Sign in again.");
  throw err instanceof Error ? err : new Error("Couldn't save. Try again.");
}

export async function createBooking(input: BookingInput): Promise<Booking> {
  if (!AUTH_LIVE) {
    const b = demo.addBooking(input);
    await pull();
    return b;
  }
  try {
    const { booking, version: v } = await call<{ booking: Booking; version: number }>("/admin/bookings", {
      method: "POST",
      body: JSON.stringify(input),
    });
    afterWrite(v, (list) => upsert(list, booking));
    return booking;
  } catch (err) {
    friendly(err);
  }
}

export async function saveBooking(id: string, patch: Partial<Booking>): Promise<Booking> {
  if (!AUTH_LIVE) {
    const b = demo.updateBooking(id, patch);
    await pull();
    if (!b) throw new Error("This booking no longer exists.");
    return b;
  }
  try {
    const { booking, version: v } = await call<{ booking: Booking; version: number }>(
      `/admin/bookings/${encodeURIComponent(id)}`,
      { method: "PATCH", body: JSON.stringify(patch) },
    );
    afterWrite(v, (list) => upsert(list, booking));
    return booking;
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) pull();
    friendly(err);
  }
}

export async function removeBooking(id: string): Promise<void> {
  if (!AUTH_LIVE) {
    demo.deleteBooking(id);
    await pull();
    return;
  }
  try {
    const { version: v } = await call<{ version: number }>(`/admin/bookings/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    afterWrite(v, (list) => list.filter((b) => b.id !== id));
  } catch (err) {
    friendly(err);
  }
}

export async function savePackages(packages: PackageRate[]): Promise<void> {
  if (!AUTH_LIVE) {
    demo.updatePackagesAndGallery({ packages });
    await pull();
    return;
  }
  try {
    const { packages: saved, version: v } = await call<{ packages: PackageRate[]; version: number }>(
      "/admin/packages",
      { method: "PUT", body: JSON.stringify({ packages }) },
    );
    setState({ packages: saved });
    afterWrite(v, (list) => list);
  } catch (err) {
    friendly(err);
  }
}
