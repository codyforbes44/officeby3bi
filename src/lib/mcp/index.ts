import { auth, defineMcp } from "@lovable.dev/mcp-js";
import getEmail from "./tools/get-email";
import listAddresses from "./tools/list-addresses";
import listCalendarEvents from "./tools/list-calendar-events";
import listDriveFiles from "./tools/list-drive-files";
import listEmails from "./tools/list-emails";
import listMailFolders from "./tools/list-mail-folders";
import markEmailsRead from "./tools/mark-emails-read";

// Vite inlines the stable ref; the published SUPABASE_URL may be a proxy.
const projectRef = import.meta.env["VITE_SUPABASE_PROJECT_ID"] ?? "project-ref-unset";

export default defineMcp({
  name: "officeby3bi",
  title: "Officeby3bi",
  version: "0.1.0",
  instructions:
    "Tools for a signed-in 3ʙɪ account: read Mail folders, addresses and messages, mark messages read, and look up Calendar events and Drive file listings. Everything is limited to the signed-in user's own data.",
  auth: auth.oauth.issuer({
    issuer: `https://${projectRef}.supabase.co/auth/v1`,
    acceptedAudiences: "authenticated",
  }),
  tools: [listMailFolders, listAddresses, listEmails, getEmail, markEmailsRead, listCalendarEvents, listDriveFiles],
});
