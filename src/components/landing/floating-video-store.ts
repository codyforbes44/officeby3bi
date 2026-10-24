import { useEffect, useSyncExternalStore } from "react";

// Counts mounted public footers; the root-level player shows while any exist,
// so the iframe survives page navigation instead of reloading per page.
let count = 0;
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());

export function useRequestFloatingVideo() {
  useEffect(() => {
    count++;
    emit();
    return () => {
      count--;
      emit();
    };
  }, []);
}

export function useFloatingVideoWanted() {
  return useSyncExternalStore(
    (f) => (subs.add(f), () => subs.delete(f)),
    () => count > 0,
    () => false,
  );
}
