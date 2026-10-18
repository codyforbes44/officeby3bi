import { CalendarDays, HardDrive, Mail, MapPin, Video } from "lucide-react";

// Booking → meeting → recording → directions → follow-up email.
const icons = [CalendarDays, Video, HardDrive, MapPin, Mail];
const desktop = [[10, 30], [24, 78], [50, 90], [76, 78], [90, 30]] as const;
const phone = [[8, 18], [8, 62], [50, 94], [92, 62], [92, 18]] as const;

function Scene({ pts, className }: { pts: readonly (readonly [number, number])[]; className: string }) {
  const d = pts.map(([x, y], i) => `${i ? "L" : "M"}${x} ${y}`).join(" ");
  return (
    <div className={`absolute inset-0 ${className}`}>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
        <path d={d} fill="none" className="stroke-primary/25" strokeWidth="0.25" vectorEffect="non-scaling-stroke" style={{ strokeWidth: 1 }} />
        <path d={d} fill="none" pathLength={100} className="hero-flow-signal stroke-primary" vectorEffect="non-scaling-stroke" style={{ strokeWidth: 2 }} />
      </svg>
      {pts.map(([x, y], i) => {
        const Icon = icons[i];
        return (
          <span key={i} className="hero-flow-node absolute flex size-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-primary/40 bg-background/70 text-primary md:size-11"
            style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${i * 2}s` }}>
            <Icon className="size-4 md:size-5" />
          </span>
        );
      })}
    </div>
  );
}

export function HeroWorkflow() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0">
      <Scene pts={desktop} className="hidden md:block" />
      <Scene pts={phone} className="md:hidden opacity-70" />
    </div>
  );
}
