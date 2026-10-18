import { createFileRoute } from "@tanstack/react-router";
import { Bell, CalendarDays, Globe, Layers, Link2, Mail, MapPin, RefreshCw, Video } from "lucide-react";
import { ProductPage, productHead } from "@/components/landing/ProductPage";
import { CalendarShowcase } from "@/components/landing/CalendarShowcase";
import showcase from "@/assets/calendar-showcase.jpg";

export const Route = createFileRoute("/products/calendar")({
  staticData: { sitemap: true },
  head: () => productHead("3ʙɪ Calendar — Online booking on your own domain", "Share a booking page, offer many meeting types, and send invites and reminders from your own email address. Guests book in seconds, no account needed.", "og-calendar.jpg"),
  component: () => (
    <ProductPage
      id="calendar"
      headline={<>Online booking on <span className="text-primary">your own domain</span>.</>}
      lead="Share one link. Customers pick a meeting type and a time in their own time zone, and get a confirmation and invite from your business address."
      note="Live now at calendar.3bi.io — guests book without an account."
      showcase={{ src: showcase, alt: "3ʙɪ Calendar: a phone booking page with meeting types and open times, a desktop week view, and a booking confirmation with Add to calendar and Join Meets buttons", width: 1600, height: 1008, labels: ["Booking pages", "Meeting types", "Time zones", "Invites from your address", "Reminders", "Meets links"] }}
      showcaseContent={<div className="mt-6"><CalendarShowcase /></div>}
      features={[
        { icon: Link2, t: "Booking pages", d: "One link per business. Share it anywhere — website, email or social." },
        { icon: Layers, t: "Many meeting types", d: "Quote calls, visits, consults — each with its own length, buffer and location." },
        { icon: Globe, t: "Any time zone", d: "Guests see open times in their own time zone automatically." },
        { icon: Mail, t: "Invites from your address", d: "Confirmations with a calendar invite come from hello@yourbusiness." },
        { icon: Bell, t: "Reminders", d: "Guests get a reminder the day before; you get a notice in Mail." },
        { icon: RefreshCw, t: "Easy changes", d: "Every guest gets a link to cancel or reschedule — no back-and-forth." },
        { icon: Video, t: "Meets link included", d: "Online meetings get a video link added automatically." },
        { icon: MapPin, t: "Directions for visits", d: "In-person bookings include a map and live-traffic directions." },
        { icon: CalendarDays, t: "Your whole day", d: "Month, week, day and agenda views, repeats, colors and multiple calendars." },
      ]}
      steps={{ title: "How it works", steps: [
        { t: "Set your hours", d: "Pick the days and times you're open for bookings." },
        { t: "Add meeting types", d: "Name them, set a length, and choose online or in person." },
        { t: "Share your link", d: "Customers book in seconds. You both get the invite." },
      ] }}
      faq={[
        { q: "Do guests need an account?", a: "No. Guests just open your link, pick a time and enter their name and email." },
        { q: "Does it work with Google, Apple or Outlook calendars?", a: "Yes. Every confirmation includes a calendar invite that adds to any of them in one tap." },
        { q: "Can I take payments at booking?", a: "Not at the moment. Bookings are free to make, and you handle payment however you do today." },
        { q: "I run more than one business. Is that OK?", a: "Yes. Create a booking page for each business, each sending from its own address." },
        { q: "What if a guest needs to change their time?", a: "Their confirmation has a link to cancel or reschedule. You're notified right away." },
      ]}
    />
  ),
});
