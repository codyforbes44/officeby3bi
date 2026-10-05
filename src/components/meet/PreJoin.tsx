import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Video } from "lucide-react";

/** Pre-join check: camera preview, mic level and a display name. */
export function PreJoin({ defaultName, onJoin }: { defaultName: string; onJoin: (name: string) => void }) {
  const [name, setName] = useState(defaultName);
  const [camOk, setCamOk] = useState<boolean | null>(null);
  const [level, setLevel] = useState(0);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    let raf = 0;
    let ctx: AudioContext | null = null;
    (async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        streamRef.current = stream;
        setCamOk(true);
        if (videoRef.current) videoRef.current.srcObject = stream;
        ctx = new AudioContext();
        const src = ctx.createMediaStreamSource(stream);
        const an = ctx.createAnalyser();
        an.fftSize = 256;
        src.connect(an);
        const data = new Uint8Array(an.frequencyBinCount);
        const loop = () => { an.getByteFrequencyData(data); setLevel(data.reduce((a, b) => a + b, 0) / data.length); raf = requestAnimationFrame(loop); };
        loop();
      } catch { setCamOk(false); }
    })();
    return () => {
      cancelAnimationFrame(raf);
      streamRef.current?.getTracks().forEach((t) => t.stop());
      ctx?.close().catch(() => {});
    };
  }, []);

  return (
    <div className="public-electric home-signal flex min-h-dvh flex-col items-center justify-center gap-6 bg-background p-6 text-foreground">
      <div className="relative w-full max-w-md space-y-4 rounded-lg border border-primary/20 bg-card/95 p-5 shadow-[var(--shadow-glow)] backdrop-blur-sm sm:p-6">
        <h1 className="text-xl font-semibold">Ready to join?</h1>
        <div className="relative rounded-xl overflow-hidden border border-border bg-black aspect-video">
          <video ref={videoRef} autoPlay muted playsInline className="w-full h-full object-cover" />
          {camOk === false && <div className="absolute inset-0 grid place-items-center text-white text-sm">Camera and mic blocked — you can still join and listen.</div>}
          <div className="absolute bottom-2 left-2 right-2 flex items-center gap-2">
            <span className="text-[11px] text-white/80">Mic</span>
            <div className="h-1.5 flex-1 rounded bg-white/20 overflow-hidden"><div className="h-full bg-primary transition-all" style={{ width: `${Math.min(100, level * 3)}%` }} /></div>
          </div>
        </div>
        <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" />
        <Button className="w-full" size="lg" disabled={!name.trim()} onClick={() => onJoin(name.trim())}>
          <Video className="h-4 w-4" /> Join meeting
        </Button>
        <p className="text-xs text-muted-foreground text-center">Nothing is sent until you join. You don't need an account.</p>
      </div>
    </div>
  );
}
