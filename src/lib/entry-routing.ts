export const ENTRY_DESTINATIONS = ["/mail/inbox", "/calendar", "/drive", "/maps", "/meet"] as const;
export type EntryDestination = (typeof ENTRY_DESTINATIONS)[number];

const HOST_ENTRIES: Record<string, EntryDestination> = {
  "inbox.3bi.io": "/mail/inbox",
  "calendar.3bi.io": "/calendar",
  "drive.3bi.io": "/drive",
  "maps.3bi.io": "/maps",
  "meet.3bi.io": "/meet",
};

export const ENTRY_RETURN_KEY = "3bi:entry-return";

export function entryDestination(host: string, pathname: string): EntryDestination | undefined {
  if (pathname !== "/") return undefined;
  return HOST_ENTRIES[host.toLowerCase()];
}

export function safeEntryDestination(value: unknown): EntryDestination | undefined {
  return ENTRY_DESTINATIONS.find((destination) => destination === value);
}