import { memo, useCallback, useEffect, useRef, useState } from "react";
import { GripHorizontal, Minus, Play, X } from "lucide-react";
import { useFloatingVideoWanted } from "./floating-video-store";

const VIDEO_ID = "ujmZ3bZOknQ";
const KEY = "floating-video";
const MARGIN = 16;
const SRC = `https://www.youtube-nocookie.com/embed/${VIDEO_ID}?autoplay=1&mute=1&playsinline=1&rel=0&modestbranding=1`;
const THUMB = `https://i.ytimg.com/vi/${VIDEO_ID}/mqdefault.jpg`;

type Pos = { x: number; y: number };

const widthFor = () => (window.innerWidth < 640 ? 240 : 320);
const heightFor = (w: number) => Math.round((w * 9) / 16) + 32;
function clamp(x: number, y: number, w: number): Pos {
  return {
    x: Math.min(Math.max(MARGIN, x), window.innerWidth - w - MARGIN),
    y: Math.min(Math.max(MARGIN, y), window.innerHeight - heightFor(w) - MARGIN),
  };
}

// Iframe isolated so drag/minimize re-renders never touch the player.
const Player = memo(function Player({ load }: { load: boolean }) {
  return load ? (
    <iframe
      className="size-full"
      src={SRC}
      title="Ʒʙɪ video"
      allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
      allowFullScreen
    />
  ) : (
    <img src={THUMB} alt="" className="size-full object-cover" decoding="async" />
  );
});

/** Mounted once at the root; shows only while a public footer is on screen. */
export function FloatingVideo() {
  const wanted = useFloatingVideoWanted();
  const [ready, setReady] = useState(false);
  const [min, setMin] = useState(false);
  const [closed, setClosed] = useState(false);
  const [load, setLoad] = useState(false);
  const [w, setW] = useState(320);
  const box = useRef<HTMLDivElement>(null);
  const pos = useRef<Pos>({ x: 0, y: 0 });
  const drag = useRef<{ dx: number; dy: number } | null>(null);
  const frame = useRef(0);

  const apply = useCallback((animate: boolean) => {
    const el = box.current;
    if (!el) return;
    el.style.transition = animate ? "transform 300ms ease-out" : "none";
    el.style.transform = `translate3d(${pos.current.x}px, ${pos.current.y}px, 0)`;
  }, []);

  const save = useCallback(
    (m = min, c = closed) => sessionStorage.setItem(KEY, JSON.stringify({ ...pos.current, min: m, closed: c })),
    [min, closed],
  );

  // Restore once.
  useEffect(() => {
    const width = widthFor();
    let s: Partial<Pos & { min: boolean; closed: boolean }> = {};
    try { s = JSON.parse(sessionStorage.getItem(KEY) || "{}"); } catch { /* ignore */ }
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    pos.current = clamp(s.x ?? window.innerWidth - width - MARGIN, s.y ?? window.innerHeight - heightFor(width) - MARGIN - 72, width);
    setW(width);
    setMin(s.min ?? reduced);
    setClosed(s.closed ?? false);
    setReady(true);
  }, []);

  // Defer the heavy YouTube embed until the page is idle.
  const visible = ready && wanted && !closed && !min;
  useEffect(() => {
    if (!visible || load) return;
    const ric = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 1500));
    const cancel = window.cancelIdleCallback ?? window.clearTimeout;
    const id = ric(() => setLoad(true), { timeout: 2500 });
    return () => cancel(id);
  }, [visible, load]);

  useEffect(() => { if (visible) apply(false); }, [visible, w, apply]);

  useEffect(() => {
    if (!visible) return;
    let t = 0;
    const onResize = () => {
      clearTimeout(t);
      t = window.setTimeout(() => {
        const width = widthFor();
        pos.current = clamp(pos.current.x, pos.current.y, width);
        setW(width);
        apply(false);
      }, 150);
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { setMin(true); save(true); } };
    window.addEventListener("resize", onResize, { passive: true });
    window.addEventListener("keydown", onKey);
    return () => { clearTimeout(t); window.removeEventListener("resize", onResize); window.removeEventListener("keydown", onKey); };
  }, [visible, apply, save]);

  if (!ready || !wanted || closed) return null;

  if (min) {
    return (
      <button
        type="button"
        onClick={() => { setMin(false); save(false); }}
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
    drag.current = { dx: e.clientX - pos.current.x, dy: e.clientY - pos.current.y };
    e.currentTarget.setPointerCapture(e.pointerId);
    box.current?.setAttribute("data-dragging", "");
  };
  const onMove = (e: React.PointerEvent) => {
    if (!drag.current) return;
    const { clientX, clientY } = e;
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      if (!drag.current) return;
      pos.current = clamp(clientX - drag.current.dx, clientY - drag.current.dy, w);
      apply(false);
    });
  };
  const onUp = () => {
    if (!drag.current) return;
    drag.current = null;
    cancelAnimationFrame(frame.current);
    box.current?.removeAttribute("data-dragging");
    const left = pos.current.x + w / 2 < window.innerWidth / 2;
    pos.current = clamp(left ? MARGIN : window.innerWidth, pos.current.y, w);
    apply(true);
    save();
  };

  return (
    <div
      ref={box}
      role="region"
      aria-label="Floating video"
      style={{ width: w }}
      className="group fixed left-0 top-0 z-40 overflow-hidden rounded-xl border border-primary/30 bg-card/90 shadow-2xl shadow-primary/10 backdrop-blur-md will-change-transform [contain:layout_paint]"
    >
      <div
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        className="flex h-8 cursor-grab touch-none select-none items-center justify-between px-2 group-data-[dragging]:cursor-grabbing"
      >
        <GripHorizontal className="size-4 text-muted-foreground" aria-hidden />
        <div className="flex items-center">
          <button type="button" onClick={() => { setMin(true); save(true); }} aria-label="Minimize video" className="grid size-7 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground">
            <Minus className="size-4" />
          </button>
          <button type="button" onClick={() => { setClosed(true); save(min, true); }} aria-label="Close video" className="grid size-7 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground">
            <X className="size-4" />
          </button>
        </div>
      </div>
      <div className="aspect-video w-full bg-background group-data-[dragging]:pointer-events-none">
        <Player load={load} />
      </div>
    </div>
  );
}
