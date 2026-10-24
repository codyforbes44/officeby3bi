import { useEffect, useRef, useState } from "react";
import { GripHorizontal, Minus, Play, X } from "lucide-react";

const VIDEO_ID = "ujmZ3bZOknQ";
const KEY = "floating-video";
const MARGIN = 16;

type Saved = { x: number; y: number; min: boolean; closed: boolean };

export function FloatingVideo() {
  const [ready, setReady] = useState(false);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [min, setMin] = useState(false);
  const [closed, setClosed] = useState(false);
  const [dragging, setDragging] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const drag = useRef<{ dx: number; dy: number } | null>(null);

  const size = () => {
    const w = window.innerWidth < 640 ? 240 : 320;
    return { w, h: Math.round((w * 9) / 16) + 32 };
  };
  const clamp = (x: number, y: number) => {
    const { w, h } = size();
    return {
      x: Math.min(Math.max(MARGIN, x), window.innerWidth - w - MARGIN),
      y: Math.min(Math.max(MARGIN, y), window.innerHeight - h - MARGIN),
    };
  };

  useEffect(() => {
    const { w, h } = size();
    let s: Partial<Saved> = {};
    try { s = JSON.parse(sessionStorage.getItem(KEY) || "{}"); } catch { /* ignore */ }
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setPos(clamp(s.x ?? window.innerWidth - w - MARGIN, s.y ?? window.innerHeight - h - MARGIN - 72));
    setMin(s.min ?? reduced);
    setClosed(s.closed ?? false);
    setReady(true);
    const onResize = () => setPos((p) => clamp(p.x, p.y));
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (ready) sessionStorage.setItem(KEY, JSON.stringify({ ...pos, min, closed }));
  }, [ready, pos, min, closed]);

  useEffect(() => {
    if (!ready || min || closed) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setMin(true); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [ready, min, closed]);

  if (!ready || closed) return null;

  if (min) {
    return (
      <button
        type="button"
        onClick={() => setMin(false)}
        aria-label="Open video"
        className="fixed right-0 top-1/2 z-40 flex -translate-y-1/2 flex-col items-center gap-1.5 rounded-l-xl border border-r-0 border-primary/40 bg-card/90 px-2 py-3 text-xs font-medium text-foreground shadow-lg backdrop-blur-md transition hover:bg-card hover:pr-3"
      >
        <Play className="size-4 fill-primary text-primary" />
        <span className="[writing-mode:vertical-rl]">Watch</span>
      </button>
    );
  }

  const onDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest("button")) return;
    drag.current = { dx: e.clientX - pos.x, dy: e.clientY - pos.y };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setDragging(true);
  };
  const onMove = (e: React.PointerEvent) => {
    if (!drag.current) return;
    setPos(clamp(e.clientX - drag.current.dx, e.clientY - drag.current.dy));
  };
  const onUp = () => {
    if (!drag.current) return;
    drag.current = null;
    setDragging(false);
    const { w } = size();
    setPos((p) => clamp(p.x + w / 2 < window.innerWidth / 2 ? MARGIN : window.innerWidth, p.y));
  };

  const { w } = size();
  return (
    <div
      ref={box}
      role="region"
      aria-label="Floating video"
      style={{ left: pos.x, top: pos.y, width: w }}
      className={`fixed z-40 overflow-hidden rounded-xl border border-primary/30 bg-card/90 shadow-2xl shadow-primary/10 backdrop-blur-md ${dragging ? "" : "transition-[left,top] duration-300 ease-out"}`}
    >
      <div
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        className={`flex h-8 touch-none select-none items-center justify-between px-2 ${dragging ? "cursor-grabbing" : "cursor-grab"}`}
      >
        <GripHorizontal className="size-4 text-muted-foreground" aria-hidden />
        <div className="flex items-center">
          <button type="button" onClick={() => setMin(true)} aria-label="Minimize video" className="grid size-7 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground">
            <Minus className="size-4" />
          </button>
          <button type="button" onClick={() => setClosed(true)} aria-label="Close video" className="grid size-7 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground">
            <X className="size-4" />
          </button>
        </div>
      </div>
      <div className={`aspect-video w-full bg-background ${dragging ? "pointer-events-none" : ""}`}>
        <iframe
          className="size-full"
          src={`https://www.youtube-nocookie.com/embed/${VIDEO_ID}?autoplay=1&mute=1&playsinline=1&rel=0&modestbranding=1`}
          title="Ʒʙɪ video"
          loading="lazy"
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
        />
      </div>
    </div>
  );
}
