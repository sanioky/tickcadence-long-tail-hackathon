"use client";
// Hydration-safe access to browser-only values via useSyncExternalStore:
// the server snapshot is used for prerender and hydration, then React switches to the live value.
import { useSyncExternalStore } from "react";

const noopSubscribe = () => () => {};

/** false during prerender/hydration, true afterwards. */
export function useIsClient(): boolean {
  return useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
}

// One shared 1-second clock for all components.
let now = Date.now();
const clockListeners = new Set<() => void>();
let timer: ReturnType<typeof setInterval> | undefined;
function subscribeClock(cb: () => void) {
  clockListeners.add(cb);
  if (!timer) {
    now = Date.now();
    timer = setInterval(() => {
      now = Date.now();
      clockListeners.forEach((l) => l());
    }, 1000);
  }
  return () => {
    clockListeners.delete(cb);
    if (clockListeners.size === 0 && timer) {
      clearInterval(timer);
      timer = undefined;
    }
  };
}

/** Current time in ms, ticking every second. `buildNow` is used for prerender and hydration. */
export function useNow(buildNow: number): number {
  return useSyncExternalStore(subscribeClock, () => now, () => buildNow);
}


// location.search as an external store (filters live in the URL; written with history.replaceState).
const URL_EVENT = "tc:urlchange";
function subscribeSearch(cb: () => void) {
  window.addEventListener("popstate", cb);
  window.addEventListener(URL_EVENT, cb);
  return () => {
    window.removeEventListener("popstate", cb);
    window.removeEventListener(URL_EVENT, cb);
  };
}
export function useSearch(): string {
  return useSyncExternalStore(subscribeSearch, () => window.location.search, () => "");
}
export function replaceSearch(params: URLSearchParams) {
  const qs = params.toString().replace(/%2C/gi, ",");
  history.replaceState(history.state, "", `${location.pathname}${qs ? `?${qs}` : ""}${location.hash}`);
  window.dispatchEvent(new Event(URL_EVENT));
}
