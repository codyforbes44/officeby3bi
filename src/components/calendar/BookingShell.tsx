import { queryOptions } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { getBookingPage } from "@/lib/booking.functions";

export const pageQuery = (slug: string) =>
  queryOptions({ queryKey: ["booking-page", slug], queryFn: () => getBookingPage({ data: { slug } }) });

export function BookingShell({ children, color }: { children: ReactNode; color?: string }) {
  return (
    <div className="public-electric home-signal min-h-dvh bg-background px-4 py-8 pt-[max(2rem,env(safe-area-inset-top))] text-foreground">
      <main className="relative mx-auto max-w-2xl rounded-lg border border-primary/20 bg-card/95 p-5 shadow-[var(--shadow-glow)] backdrop-blur-sm sm:p-8" style={color ? { borderTop: `4px solid ${color}` } : undefined}>
        {children}
      </main>
      <p className="mt-6 text-center text-xs text-muted-foreground">Scheduling by <span className="text-primary">3ʙɪ</span> Calendar</p>
    </div>
  );
}
