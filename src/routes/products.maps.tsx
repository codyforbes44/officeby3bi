import { createFileRoute } from "@tanstack/react-router";
import { CalendarDays, LocateFixed, Navigation, Search, Share2, Star } from "lucide-react";
import { ProductPage, productHead } from "@/components/landing/ProductPage";

export const Route = createFileRoute("/products/maps")({
  head: () => productHead("3ʙɪ Maps — Free maps and directions for your business", "Search any address, get driving, walking and cycling directions, and show customers exactly where to find you — built on open maps.", "og-maps.jpg"),
  component: () => (
    <ProductPage
      id="maps"
      headline={<>Help customers <span className="text-primary">find you</span>.</>}
      lead="Fast, private maps built on OpenStreetMap — search, directions and your location on every booking page."
      note="Live now at maps.3bi.io — free, no account needed to search or get directions."
      features={[
        { icon: Search, t: "Search anywhere", d: "Find addresses, businesses and places worldwide as you type." },
        { icon: Navigation, t: "Turn-by-turn directions", d: "Drive, walk or bike, with time, distance and every step." },
        { icon: CalendarDays, t: "On your booking pages", d: "In-person meetings show a map and a Get directions button." },
        { icon: Star, t: "Saved places", d: "Keep Home, Work and customer addresses one tap away." },
        { icon: Share2, t: "Share a link", d: "Send a place or a route to anyone — it opens on any phone." },
        { icon: LocateFixed, t: "Private by design", d: "Open source maps, no ad tracking, your location stays on your device." },
      ]}
    />
  ),
});
