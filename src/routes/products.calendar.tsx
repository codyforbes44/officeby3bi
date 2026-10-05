import { createFileRoute } from "@tanstack/react-router";
import { Bell, CalendarDays, Globe, Link2, Mail, Repeat } from "lucide-react";
import { ProductPage, productHead } from "@/components/landing/ProductPage";

export const Route = createFileRoute("/products/calendar")({
  head: () => productHead("3ʙɪ Calendar — Calendar and online booking", "Share a booking page, offer multiple meeting types and send invites and reminders from your own email address.", "og-calendar.jpg"),
  component: () => (
    <ProductPage
      id="calendar"
      headline={<>Let customers <span className="text-primary">book you</span> in seconds.</>}
      lead="A calendar for your day and public booking pages for your customers — with confirmations sent from your own address."
      features={[
        { icon: Link2, t: "Booking pages", d: "One link per business with as many meeting types as you need." },
        { icon: Globe, t: "Any time zone", d: "Guests see open times in their own time zone automatically." },
        { icon: Mail, t: "From your address", d: "Confirmations with calendar invites come from hello@yourbusiness." },
        { icon: Bell, t: "Reminders", d: "Guests get a reminder the day before; you get a notice in Mail." },
        { icon: Repeat, t: "Repeats & guests", d: "Recurring events, colors, multiple calendars and drag to reschedule." },
        { icon: CalendarDays, t: "Every view", d: "Month, week, day and agenda — built for phones first." },
      ]}
    />
  ),
});
