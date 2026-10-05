import { queryOptions } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { getBookingPage } from "@/lib/booking.functions";

export const pageQuery = (slug: string) =>
  queryOptions({ queryKey: ["booking-page", slug], queryFn: () => getBookingPage({ data: { slug } }) });

export function BookingShell({ children, color }: { children: ReactNode; color?: string }) {
  return (
    <div className="min-h-dvh bg-background px-4 py-8 pt-[max(2rem,env(safe-area-inset-top))]">
      <main className="mx-auto max-w-2xl rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-8" style={color ? { borderTop: `4px solid ${color}` } : undefined}>
        {children}
      </main>
      <p className="mt-6 text-center text-xs text-muted-foreground">Scheduling by <span className="text-primary">3ʙɪ</span> Calendar</p>
    </div>
  );
}
