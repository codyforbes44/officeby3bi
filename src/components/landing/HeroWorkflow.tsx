import { CalendarDays, HardDrive, Mail, MapPin, Video } from "lucide-react";

// Booking → meeting → recording → directions → follow-up email.
const icons = [CalendarDays, Video, HardDrive, MapPin, Mail];
export const WORKFLOW_STEPS = ["Booked", "Met", "Saved", "Arrived", "Followed up"] as const;
const desktop = [[10, 30], [24, 78], [50, 90], [76, 78], [90, 30]] as const;
const strip = [[10, 50], [30, 50], [50, 50], [70, 50], [90, 50]] as const;

function Scene({ pts, className }: { pts: readonly (readonly [number, number])[]; className: string }) {
  const d = pts.map(([x, y], i) => `${i ? "L" : "M"}${x} ${y}`).join(" ");
  return (
    <div className={className}>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
        <path d={d} fill="none" className="stroke-primary/25" style={{ strokeWidth: 1 }} vectorEffect="non-scaling-stroke" />
        <path d={d} fill="none" pathLength={100} className="hero-flow-signal stroke-primary" style={{ strokeWidth: 0.35 }} />
      </svg>
      {pts.map(([x, y], i) => {
        const Icon = icons[i] ?? Mail;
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

/** Full background scene, tablet and up. */
export function HeroWorkflow() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 hidden md:block">
      <Scene pts={desktop} className="absolute inset-0" />
    </div>
  );
}

/** Slim inline strip for phones, placed below the domain box. */
export function HeroWorkflowStrip() {
  return <div aria-hidden className="pointer-events-none relative h-14 w-full max-w-sm md:hidden"><Scene pts={strip} className="absolute inset-0" /></div>;
}

/** Caption that lights each step as its app icon glows. */
export function HeroWorkflowCaption() {
  return (
    <p className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-xs font-medium sm:text-sm">
      <span className="sr-only">One booking flows through every app: </span>
      {WORKFLOW_STEPS.map((step, i) => (
        <span key={step} className="flex items-center gap-2">
          <span className="hero-flow-word" style={{ animationDelay: `${i * 2}s` }}>{step}</span>
          {i < WORKFLOW_STEPS.length - 1 && <span aria-hidden className="text-muted-foreground/50">→</span>}
        </span>
      ))}
    </p>
  );
}
