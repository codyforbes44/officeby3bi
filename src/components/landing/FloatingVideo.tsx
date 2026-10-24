import { memo, useCallback, useEffect, useRef, useState } from "react";
import { GripHorizontal, Maximize2, Minimize2, Minus, Play, Volume2, VolumeX, X } from "lucide-react";
import { useFloatingVideoWanted } from "./floating-video-store";

const VIDEO_ID = "ujmZ3bZOknQ";
const KEY = "floating-video";
const SRC = `https://www.youtube-nocookie.com/embed/${VIDEO_ID}?autoplay=1&mute=1&playsinline=1&rel=0&modestbranding=1`;
const THUMB = `https://i.ytimg.com/vi/${VIDEO_ID}/mqdefault.jpg`;
const GAP = 12;
const HEADER = 72; // keeps clear of the sticky site header
const TOAST_LIFT = 96;

type Corner = "tl" | "tr" | "bl" | "br";
type Pos = { x: number; y: number };
type Insets = { t: number; r: number; b: number; l: number };

const bar = () => (window.innerWidth < 640 ? 44 : 34);
function widthFor(large: boolean) {
  const vw = window.innerWidth;
  if (vw < 640) return large ? vw - 24 : Math.min(260, Math.round(vw * 0.72));
  if (vw < 1024) return large ? 420 : 280;
  return large ? 480 : 320;
}
const heightFor = (w: number) => Math.round((w * 9) / 16) + bar();

function readInsets(): Insets {
  const el = document.createElement("div");
  el.style.cssText =
    "position:fixed;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)";
  document.body.appendChild(el);
  const s = getComputedStyle(el);
  const r = { t: parseFloat(s.paddingTop) || 0, r: parseFloat(s.paddingRight) || 0, b: parseFloat(s.paddingBottom) || 0, l: parseFloat(s.paddingLeft) || 0 };
  el.remove();
  return r;
}

function bounds(w: number, ins: Insets, lift: number) {
  const h = heightFor(w);
  return {
    minX: GAP + ins.l,
    maxX: window.innerWidth - w - GAP - ins.r,
    minY: HEADER + ins.t,
    maxY: window.innerHeight - h - GAP - ins.b - lift,
  };
}
function cornerPos(c: Corner, w: number, ins: Insets, lift: number): Pos {
  const b = bounds(w, ins, lift);
  return { x: c[1] === "l" ? b.minX : b.maxX, y: c[0] === "t" ? b.minY : Math.max(b.minY, b.maxY) };
}
function nearest(p: Pos, w: number): Corner {
  const h = heightFor(w);
  const v = p.y + h / 2 < window.innerHeight / 2 ? "t" : "b";
  const hz = p.x + w / 2 < window.innerWidth / 2 ? "l" : "r";
  return `${v}${hz}` as Corner;
}

// Iframe isolated so drag/minimize re-renders never touch the player.
const Player = memo(function Player({
  load,
  onPlay,
  frameRef,
  onReady,
}: {
  load: boolean;
  onPlay: () => void;
  frameRef: React.RefObject<HTMLIFrameElement | null>;
  onReady: () => void;
}) {
  if (load)
    return (
      <iframe
        ref={frameRef}
        className="size-full"
        src={`${SRC}&enablejsapi=1&origin=${encodeURIComponent(window.location.origin)}`}
        title="Ʒʙɪ video"
        allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
        allowFullScreen
        onLoad={(e) => {
          e.currentTarget.contentWindow?.postMessage(JSON.stringify({ event: "listening", id: "fv" }), "*");
          onReady();
        }}
      />
    );
  return (
    <button type="button" onClick={onPlay} aria-label="Play video" className="group/play relative size-full">
      <img src={THUMB} alt="" className="size-full object-cover" decoding="async" />
      <span className="absolute inset-0 grid place-items-center bg-background/30">
        <span className="grid size-11 place-items-center rounded-full bg-primary text-primary-foreground shadow-lg transition group-hover/play:scale-105">
          <Play className="size-5 fill-current" />
        </span>
      </span>
    </button>
  );
});

/** Mounted once at the root; shows only while a public footer is on screen. */
export function FloatingVideo() {
  const wanted = useFloatingVideoWanted();
  const [ready, setReady] = useState(false);
  const [min, setMin] = useState(false);
  const [closed, setClosed] = useState(false);
  const [large, setLarge] = useState(false);
  const [corner, setCorner] = useState<Corner>("br");
  const [load, setLoad] = useState(false);
  const [muted, setMuted] = useState(true);
  const [playerReady, setPlayerReady] = useState(false);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const lastTap = useRef(0);

  const setSound = useCallback((on: boolean) => {
    const win = frameRef.current?.contentWindow;
    if (!win) return;
    const cmd = (func: string, args: unknown[] = []) => win.postMessage(JSON.stringify({ event: "command", func, args }), "*");
    if (on) { cmd("unMute"); cmd("setVolume", [100]); cmd("playVideo"); } else cmd("mute");
    setMuted(!on);
  }, []);
  const [saveData, setSaveData] = useState(false);
  const [covered, setCovered] = useState(false);
  const [lift, setLift] = useState(0);
  const [w, setW] = useState(320);
  const [desktop, setDesktop] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const pos = useRef<Pos>({ x: 0, y: 0 });
  const ins = useRef<Insets>({ t: 0, r: 0, b: 0, l: 0 });
  const drag = useRef<{ dx: number; dy: number; moved: boolean } | null>(null);
  const frame = useRef(0);
  const reduced = useRef(false);

  const apply = useCallback((animate: boolean) => {
    const el = box.current;
    if (!el) return;
    el.style.transition = animate && !reduced.current ? "transform 280ms cubic-bezier(.2,.8,.2,1)" : "none";
    el.style.transform = `translate3d(${pos.current.x}px, ${pos.current.y}px, 0)`;
  }, []);

  const persist = useCallback((patch: Record<string, unknown>) => {
    let s = {};
    try { s = JSON.parse(sessionStorage.getItem(KEY) || "{}"); } catch { /* ignore */ }
    sessionStorage.setItem(KEY, JSON.stringify({ ...s, ...patch }));
  }, []);

  // Restore once.
  useEffect(() => {
    let s: Partial<{ corner: Corner; min: boolean; closed: boolean; large: boolean }> = {};
    try { s = JSON.parse(sessionStorage.getItem(KEY) || "{}"); } catch { /* ignore */ }
    reduced.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    ins.current = readInsets();
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    setSaveData(!!conn?.saveData);
    setCorner(s.corner ?? "br");
    setLarge(!!s.large);
    setMin(s.min ?? reduced.current);
    setClosed(!!s.closed);
    setDesktop(window.innerWidth >= 1024);
    setW(widthFor(!!s.large));
    setReady(true);
  }, []);

  const visible = ready && wanted && !closed && !min;

  // Defer the heavy YouTube embed until idle; skip auto-load on data saver.
  useEffect(() => {
    if (!visible || load || saveData) return;
    const ric = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 1500));
    const cancel = window.cancelIdleCallback ?? window.clearTimeout;
    const id = ric(() => setLoad(true), { timeout: 2500 });
    return () => cancel(id);
  }, [visible, load, saveData]);

  // Place in the current corner whenever size, corner, or toast lift changes.
  useEffect(() => {
    if (!visible || drag.current) return;
    pos.current = cornerPos(corner, w, ins.current, corner[0] === "b" ? lift : 0);
    apply(true);
  }, [visible, corner, w, lift, apply]);

  // Resize/rotate, keyboard-open detection.
  useEffect(() => {
    if (!ready || !wanted) return;
    let t = 0;
    const onResize = () => {
      clearTimeout(t);
      t = window.setTimeout(() => {
        ins.current = readInsets();
        setDesktop(window.innerWidth >= 1024);
        setW(widthFor(large));
        pos.current = cornerPos(corner, widthFor(large), ins.current, 0);
        apply(false);
      }, 120);
    };
    window.addEventListener("resize", onResize, { passive: true });
    window.addEventListener("orientationchange", onResize);
    return () => { clearTimeout(t); window.removeEventListener("resize", onResize); window.removeEventListener("orientationchange", onResize); };
  }, [ready, wanted, large, corner, apply]);

  // Hide under open menus/dialogs and while typing on phones; lift above toasts.
  useEffect(() => {
    if (!ready || !wanted) return;
    const check = () => {
      const overlay = !!document.querySelector('[role="dialog"][data-state="open"], [role="alertdialog"][data-state="open"], [data-radix-popper-content-wrapper] [role="menu"]');
      const a = document.activeElement as HTMLElement | null;
      const typing = window.innerWidth < 1024 && !!a && (a.tagName === "INPUT" || a.tagName === "TEXTAREA" || a.isContentEditable);
      const vv = window.visualViewport;
      const kb = !!vv && window.innerWidth < 1024 && vv.height < window.innerHeight * 0.75;
      setCovered(overlay || typing || kb);
      setLift(document.querySelector("[data-sonner-toast]") ? TOAST_LIFT : 0);
    };
    const mo = new MutationObserver(check);
    mo.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["data-state"] });
    document.addEventListener("focusin", check);
    document.addEventListener("focusout", check);
    window.visualViewport?.addEventListener("resize", check);
    check();
    return () => {
      mo.disconnect();
      document.removeEventListener("focusin", check);
      document.removeEventListener("focusout", check);
      window.visualViewport?.removeEventListener("resize", check);
    };
  }, [ready, wanted]);

  const minimize = useCallback(() => { setMin(true); persist({ min: true }); }, [persist]);

  useEffect(() => {
    if (!visible) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") minimize(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [visible, minimize]);

  if (!ready || !wanted || closed) return null;

  if (min) {
    return (
      <button
        type="button"
        onClick={() => { setMin(false); persist({ min: false }); }}
        aria-label="Open video"
        style={{ right: 0, bottom: `calc(28% + env(safe-area-inset-bottom))`, paddingRight: `calc(0.5rem + env(safe-area-inset-right))` }}
        className={`fixed z-40 flex min-h-11 flex-col items-center gap-1.5 rounded-l-xl border border-r-0 border-primary/40 bg-card/90 py-3 pl-2 text-xs font-medium text-foreground shadow-lg backdrop-blur-md transition hover:bg-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${covered ? "pointer-events-none opacity-0" : "opacity-100"}`}
      >
        <Play className="size-4 fill-primary text-primary" aria-hidden />
        <span className="[writing-mode:vertical-rl]">Watch</span>
      </button>
    );
  }

  const toggleSize = () => {
    const n = !large;
    setLarge(n);
    setW(widthFor(n));
    persist({ large: n });
  };
  const onDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest("button")) return;
    drag.current = { dx: e.clientX - pos.current.x, dy: e.clientY - pos.current.y, moved: false };
    e.currentTarget.setPointerCapture(e.pointerId);
    box.current?.setAttribute("data-dragging", "");
    if (box.current) box.current.style.transition = "none";
  };
  const onMove = (e: React.PointerEvent) => {
    if (!drag.current) return;
    const { clientX, clientY } = e;
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      const d = drag.current;
      if (!d) return;
      d.moved = true;
      const b = bounds(w, ins.current, 0);
      pos.current = {
        x: Math.min(Math.max(b.minX, clientX - d.dx), window.innerWidth - w * 0.35), // allow flick off right edge
        y: Math.min(Math.max(b.minY, clientY - d.dy), b.maxY),
      };
      apply(false);
    });
  };
  const onUp = () => {
    const d = drag.current;
    if (!d) return;
    drag.current = null;
    cancelAnimationFrame(frame.current);
    box.current?.removeAttribute("data-dragging");
    if (!d.moved) {
      const now = Date.now();
      if (now - lastTap.current < 320) { lastTap.current = 0; toggleSize(); return; }
      lastTap.current = now;
    }
    if (pos.current.x > window.innerWidth - w * 0.6) { minimize(); return; }
    const c = nearest(pos.current, w);
    setCorner(c);
    persist({ corner: c });
    pos.current = cornerPos(c, w, ins.current, c[0] === "b" ? lift : 0);
    apply(true);
  };
  const onBarKey = (e: React.KeyboardEvent) => {
    const map: Record<string, (c: Corner) => Corner> = {
      ArrowLeft: (c) => `${c[0]}l` as Corner,
      ArrowRight: (c) => `${c[0]}r` as Corner,
      ArrowUp: (c) => `t${c[1]}` as Corner,
      ArrowDown: (c) => `b${c[1]}` as Corner,
    };
    const f = map[e.key];
    if (!f) return;
    e.preventDefault();
    const c = f(corner);
    setCorner(c);
    persist({ corner: c });
  };

  const btn = "grid size-11 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:size-8";

  return (
    <div
      ref={box}
      role="region"
      aria-label="Floating video"
      style={{ width: w }}
      className={`group fixed left-0 top-0 z-40 overflow-hidden rounded-xl border border-primary/30 bg-card/90 shadow-2xl shadow-primary/10 backdrop-blur-md will-change-transform [contain:layout_paint] transition-opacity duration-200 ${covered ? "pointer-events-none opacity-0" : "opacity-100"}`}
    >
      <div
        tabIndex={0}
        role="toolbar"
        aria-label="Video window. Arrow keys move it, Escape minimizes."
        onKeyDown={onBarKey}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        className="flex h-11 cursor-grab touch-none select-none items-center justify-between pl-3 pr-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring group-data-[dragging]:cursor-grabbing sm:h-[34px]"
      >
        <GripHorizontal className="size-4 shrink-0 text-muted-foreground" aria-hidden />
        <div className="flex items-center">
          {load && (
            <button type="button" onClick={() => setSound(muted)} aria-label={muted ? "Turn sound on" : "Mute video"} aria-pressed={!muted} className={btn}>
              {muted ? <VolumeX className="size-4" /> : <Volume2 className="size-4 text-primary" />}
            </button>
          )}
          {desktop && (
            <button
              type="button"
              onClick={toggleSize}
              aria-label={large ? "Smaller video" : "Larger video"}
              className={btn}
            >
              {large ? <Minimize2 className="size-4" /> : <Maximize2 className="size-4" />}
            </button>
          )}
          <button type="button" onClick={minimize} aria-label="Minimize video" className={btn}>
            <Minus className="size-4" />
          </button>
          <button type="button" onClick={() => { setClosed(true); persist({ closed: true }); }} aria-label="Close video" className={btn}>
            <X className="size-4" />
          </button>
        </div>
      </div>
      <div className="relative aspect-video w-full bg-background group-data-[dragging]:pointer-events-none">
        <Player load={load} onPlay={() => setLoad(true)} frameRef={frameRef} onReady={() => setPlayerReady(true)} />
        {load && playerReady && muted && (
          <button
            type="button"
            onClick={() => setSound(true)}
            className="absolute bottom-2 left-1/2 inline-flex min-h-11 -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/30 transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            <Volume2 className="size-4" aria-hidden />
            Tap for sound
          </button>
        )}
      </div>
    </div>
  );
}
