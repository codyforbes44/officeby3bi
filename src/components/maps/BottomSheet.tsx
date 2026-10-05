import { useEffect, useRef, useState, type ReactNode } from "react";

export type Snap = "peek" | "half" | "full";

/**
 * Draggable bottom sheet on phones (three snap heights); a fixed left side panel from md up.
 * `header` stays pinned; `children` scroll.
 */
export function BottomSheet({ snap, onSnap, header, children, label }: {
  snap: Snap; onSnap: (s: Snap) => void; header: ReactNode; children: ReactNode; label: string;
}) {
  const [drag, setDrag] = useState<number | null>(null);
  const start = useRef<{ y: number; h: number } | null>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const [vh, setVh] = useState(800);

  useEffect(() => {
    const f = () => setVh(window.innerHeight);
    f(); window.addEventListener("resize", f);
    return () => window.removeEventListener("resize", f);
  }, []);

  const heights: Record<Snap, number> = { peek: 168, half: Math.round(vh * 0.5), full: vh - 56 };
  const h = drag ?? heights[snap];

  function end() {
    if (drag == null) return;
    const order: Snap[] = ["peek", "half", "full"];
    const nearest = order.reduce((a, b) => (Math.abs(heights[b] - drag) < Math.abs(heights[a] - drag) ? b : a));
    setDrag(null); start.current = null; onSnap(nearest);
  }

  return (
    <section
      ref={sheet} aria-label={label}
      style={{ ["--sheet-h" as string]: `${h}px` }}
      className={`pointer-events-auto fixed inset-x-0 bottom-0 z-20 flex h-[var(--sheet-h)] flex-col rounded-t-xl border border-b-0 border-primary/20 bg-background/95 pb-[env(safe-area-inset-bottom)] shadow-[var(--shadow-glow)] backdrop-blur ${drag == null ? "transition-[height] duration-300 ease-out motion-reduce:transition-none" : ""}
        md:absolute md:inset-y-4 md:left-4 md:right-auto md:h-auto md:w-96 md:rounded-lg md:border-b md:pb-0 lg:w-[26rem]`}
    >
      <div
        className="flex shrink-0 touch-none cursor-grab justify-center pb-1 pt-2.5 md:hidden"
        onPointerDown={(e) => { (e.target as HTMLElement).setPointerCapture(e.pointerId); start.current = { y: e.clientY, h }; setDrag(h); }}
        onPointerMove={(e) => { if (start.current) setDrag(Math.min(vh - 40, Math.max(120, start.current.h + (start.current.y - e.clientY)))); }}
        onPointerUp={end} onPointerCancel={end}
      >
        <button
          type="button" aria-label={snap === "full" ? "Shrink panel" : "Expand panel"}
          onClick={() => drag == null && onSnap(snap === "full" ? "peek" : snap === "peek" ? "half" : "full")}
          className="flex h-6 w-16 items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span className="h-1.5 w-10 rounded-full bg-muted-foreground/40" />
        </button>
      </div>
      <div className="shrink-0">{header}</div>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">{children}</div>
    </section>
  );
}
