import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/**
 * Reads a browser-only value (the current IST day, today's seed) without a setState-in-effect.
 * It is `null` on the server and during hydration, then the real value, so pages stay static and
 * never freeze the build-time day. `compute` must return a primitive (stable between calls).
 */
export function useClientValue<T extends string | number | boolean>(compute: () => T): T | null {
  return useSyncExternalStore<T | null>(subscribe, compute, () => null);
}
