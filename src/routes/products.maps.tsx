import { createFileRoute } from "@tanstack/react-router";
import { Bike, CalendarDays, Gauge, Navigation, Search, Share2 } from "lucide-react";
import { ProductPage, productHead } from "@/components/landing/ProductPage";
import showcase from "@/assets/maps-showcase.jpg";
import { MapsTry } from "@/components/landing/MapsTry";
import { MapsShowcase } from "@/components/landing/MapsShowcase";

export const Route = createFileRoute("/products/maps")({
  staticData: { sitemap: true },
  head: () => productHead("3ʙɪ Maps — Maps and live-traffic directions for your business", "Maps and live-traffic directions for your business, powered by Mapbox. Business search as you type, turn-by-turn routes, and directions on every booking page.", "og-maps.jpg"),
  component: () => (
    <ProductPage
      id="maps"
      headline={<>Help customers <span className="text-primary">find you</span>.</>}
      lead="Maps and live-traffic directions for your business, powered by Mapbox — smart search, turn-by-turn routes and a map on every booking page."
      heroAction={<MapsTry />}
      note="Live now at maps.3bi.io — no account needed to search or get directions."
      showcase={{
        src: showcase, width: 1600, height: 1008,
        alt: "3ʙɪ Maps on desktop and phone: a dark map with a cyan driving route and a live-traffic slowdown, place search suggestions, a booking card with a mini map and directions button, a share sheet and turn-by-turn steps.",
        labels: ["Search", "Live traffic", "Directions", "Booking pages", "Share"],
      }}
      showcaseContent={<div className="mt-6"><MapsShowcase /></div>}
      steps={{ title: "How customers use it", steps: [
        { t: "They find you", d: "Your business shows up as they type, with your address on the map." },
        { t: "They get live-traffic directions", d: "Drive, walk or bike — or open the route in Apple or Google Maps." },
        { t: "They arrive on time", d: "Booking confirmations include a map and a directions link, so nobody gets lost." },
      ] }}
      features={[
        { icon: Search, t: "Smart place search", d: "Find businesses, landmarks and addresses by name as you type, ranked near you." },
        { icon: Navigation, t: "Live-traffic directions", d: "Driving times that account for current traffic, every turn listed, and a Start button that follows you." },
        { icon: Bike, t: "Walk and bike routes", d: "Walking and cycling directions with time and distance for each step." },
        { icon: CalendarDays, t: "On every booking page", d: "In-person meetings show a map, and confirmation emails include a directions link." },
        { icon: Share2, t: "Share and save", d: "Send a place or route by link, and keep Home, Work and customers one tap away. Your location stays on your device unless you share it." },
        { icon: Gauge, t: "Built to scale", d: "Hosted by Mapbox with search and directions on our servers, so everything stays fast when traffic spikes." },
      ]}
    />
  ),
});
