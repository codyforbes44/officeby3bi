/**
 * Browser-only wrapper around the LiveKit call screen. The LiveKit code lives
 * in ./CallInner and is only reached through this dynamic import() so the
 * published server never loads it.
 */
import { useEffect, useState, type ComponentType } from "react";
import type { CallProps } from "./CallInner";

export function Call(props: CallProps) {
  const [Inner, setInner] = useState<ComponentType<CallProps> | null>(null);
  useEffect(() => { import("./CallInner").then((m) => setInner(() => m.CallInner)); }, []);
  if (!Inner) return <div className="secure-electric fixed inset-0 grid place-items-center bg-background text-sm text-foreground">Connecting…</div>;
  return <Inner {...props} />;
}
