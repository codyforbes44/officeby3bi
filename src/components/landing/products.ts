import { CalendarDays, HardDrive, Mail, Map as MapIcon, Video, type LucideIcon } from "lucide-react";

export type ProductId = "mail" | "calendar" | "drive" | "meet" | "maps";

export type Product = {
  id: ProductId;
  name: string;
  short: string;
  tag: string;
  icon: LucideIcon;
  host: string;
  to: "/products/mail" | "/products/calendar" | "/products/drive" | "/products/meet" | "/products/maps";
  points: string[];
  soon?: boolean;
};

/** Single source for nav, footer, cards and product pages. */
export const PRODUCTS: Product[] = [
  {
    id: "mail", name: "3ʙɪ Mail", short: "Mail", tag: "Email on your domain", icon: Mail, host: "inbox.3bi.io", to: "/products/mail",
    points: ["hello@, sales@ and aliases — one inbox", "AI summaries and replies when you ask", "Spam control and one-click unsubscribe"],
  },
  {
    id: "calendar", name: "3ʙɪ Calendar", short: "Calendar", tag: "Calendar & bookings", icon: CalendarDays, host: "calendar.3bi.io", to: "/products/calendar",
    points: ["Booking pages with many meeting types", "Guests book in their own time zone", "Invites and reminders from your address"],
  },
  {
    id: "drive", name: "3ʙɪ Drive", short: "Drive", tag: "Private file storage", icon: HardDrive, host: "drive.3bi.io", to: "/products/drive",
    points: ["Previews for photos, video, PDFs and Office", "Share with collaborators or protected links", "Uploads up to 5 GB that resume on weak signal"],
  },
  {
    id: "meet", name: "3ʙɪ Meets", short: "Meets", tag: "Video meetings", icon: Video, host: "meet.3bi.io", to: "/products/meet",
    points: ["HD video guests join from a link", "Recordings saved straight to Drive", "Live captions and AI notes by email"],
  },
  {
    id: "maps", name: "3ʙɪ Maps", short: "Maps", tag: "Maps & directions", icon: MapIcon, host: "maps.3bi.io", to: "/products/maps",
    points: ["Find businesses and addresses as you type", "Live-traffic driving, walking and cycling directions", "Directions on every booking page"],
  },
];
export const OS_URL = "https://os.3bi.io";
