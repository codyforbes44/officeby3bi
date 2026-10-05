import { createFileRoute } from "@tanstack/react-router";
import { CalendarDays, Captions, DoorOpen, HardDrive, MonitorUp, Video } from "lucide-react";
import { ProductPage, productHead } from "@/components/landing/ProductPage";

export const Route = createFileRoute("/products/meet")({
  head: () => productHead("3ʙɪ Meets — Video meetings with AI notes", "HD video meetings with guest links, waiting rooms, recordings saved to Drive and AI notes emailed after every call."),
  component: () => (
    <ProductPage
      id="meet"
      headline={<>Meetings that <span className="text-primary">take their own notes</span>.</>}
      lead="HD video calls guests join from a link — recorded to Drive, captioned live and summarized by AI when you hang up."
      note="Coming soon to meet.3bi.io — sign up now and it's included."
      features={[
        { icon: Video, t: "HD video & audio", d: "Grid or speaker view, noise reduction and background blur." },
        { icon: MonitorUp, t: "Screen share", d: "Share a window or your whole screen, with sound." },
        { icon: DoorOpen, t: "Guest links & waiting room", d: "No account needed for guests; you decide who comes in." },
        { icon: HardDrive, t: "Recordings to Drive", d: "Every recording lands in your Drive, ready to share." },
        { icon: Captions, t: "AI notes", d: "Live captions, a transcript and a summary with action items." },
        { icon: CalendarDays, t: "Built into Calendar", d: "Bookings and events get a meeting link automatically." },
      ]}
    />
  ),
});
