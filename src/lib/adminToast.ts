"use client";

import { useSyncExternalStore } from "react";

export type ToastTone = "success" | "error" | "info" | "loading";

export interface AdminToastItem {
  id: string;
  tone: ToastTone;
  title: string;
  detail?: string;
  action?: ToastAction;
}

export interface ToastAction {
  label: string;
  run: () => void;
}

const MAX_TOASTS = 3;
const DEFAULT_DURATIONS: Record<ToastTone, number> = {
  success: 3400,
  info: 3200,
  error: 4800,
  loading: 0,
};

let toasts: AdminToastItem[] = [];
const toastListeners = new Set<() => void>();
const timers = new Map<string, ReturnType<typeof setTimeout>>();

let routing = false;
let routeSafetyTimer: ReturnType<typeof setTimeout> | null = null;
const routeListeners = new Set<() => void>();

function emitToasts() {
  toastListeners.forEach((l) => l());
}

function emitRoute() {
  routeListeners.forEach((l) => l());
}

function scheduleDismiss(id: string, durationMs: number) {
  const prev = timers.get(id);
  if (prev) clearTimeout(prev);
  timers.delete(id);
  if (durationMs > 0) {
    timers.set(
      id,
      setTimeout(() => dismissToast(id), durationMs)
    );
  }
}

export function dismissToast(id: string) {
  const prev = timers.get(id);
  if (prev) clearTimeout(prev);
  timers.delete(id);
  if (!toasts.some((t) => t.id === id)) return;
  toasts = toasts.filter((t) => t.id !== id);
  emitToasts();
}

function pushToast(
  tone: ToastTone,
  title: string,
  detail?: string,
  // Longer with a button, so there is time to reach it.
  durationMs = DEFAULT_DURATIONS[tone],
  action?: ToastAction
): string {
  const id = `t-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const next = [...toasts, { id, tone, title, detail, action }];
  if (next.length > MAX_TOASTS) {
    const dropped = next.shift();
    if (dropped) {
      const t = timers.get(dropped.id);
      if (t) clearTimeout(t);
      timers.delete(dropped.id);
    }
  }
  toasts = next;
  scheduleDismiss(id, durationMs);
  emitToasts();
  return id;
}

export function updateToast(
  id: string,
  patch: { tone: ToastTone; title: string; detail?: string }
) {
  if (!toasts.some((t) => t.id === id)) {
    pushToast(patch.tone, patch.title, patch.detail);
    return;
  }
  toasts = toasts.map((t) =>
    t.id === id ? { ...t, tone: patch.tone, title: patch.title, detail: patch.detail } : t
  );
  scheduleDismiss(id, DEFAULT_DURATIONS[patch.tone]);
  emitToasts();
}

export const adminToast = {
  success: (title: string, detail?: string, action?: ToastAction) =>
    pushToast("success", title, detail, action ? 8000 : undefined, action),
  error: (title: string, detail?: string) => pushToast("error", title, detail),
  info: (title: string, detail?: string) => pushToast("info", title, detail),
  loading: (title: string, detail?: string) => pushToast("loading", title, detail, 0),
  update: updateToast,
  dismiss: dismissToast,
};

export function beginRouteTransition() {
  if (routeSafetyTimer) clearTimeout(routeSafetyTimer);
  routing = true;
  emitRoute();
  // Safety fallback in case navigation is cancelled or stays on same route
  routeSafetyTimer = setTimeout(() => {
    routing = false;
    emitRoute();
  }, 4000);
}

export function endRouteTransition() {
  if (routeSafetyTimer) {
    clearTimeout(routeSafetyTimer);
    routeSafetyTimer = null;
  }
  if (!routing) return;
  routing = false;
  emitRoute();
}

const EMPTY_TOASTS: AdminToastItem[] = [];

export function useAdminToasts(): AdminToastItem[] {
  return useSyncExternalStore(
    (cb) => {
      toastListeners.add(cb);
      return () => toastListeners.delete(cb);
    },
    () => toasts,
    () => EMPTY_TOASTS
  );
}

export function useRouteTransitioning(): boolean {
  return useSyncExternalStore(
    (cb) => {
      routeListeners.add(cb);
      return () => routeListeners.delete(cb);
    },
    () => routing,
    () => false
  );
}
