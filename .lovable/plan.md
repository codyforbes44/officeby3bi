# 3ʙɪ Calendar at calendar.3bi.io

## What you'll get

A calendar that uses the same account and sign-in as 3ʙɪ Mail, at **calendar.3bi.io**, with links between Mail and Calendar in the menu.

**Your calendar**
- Month, week, day and agenda views, with a phone-friendly layout first.
- Create, edit, drag to move and delete events: title, time, all-day, location, notes, color, and invited guests.
- Repeating events (daily, weekly, monthly, yearly).
- Several calendars you can show or hide (e.g. Personal, Magnolia Maids), plus search.
- Live updates across your devices.

**Bookings**
- **Business booking pages:** one page per business, tied to a domain address. Examples: `calendar.3bi.io/book/magnoliamaids` sends from hello@magnoliamaids.pro, and `/book/bookme` sends from a bookme.bet address. Each page has its own name, logo color, time zone and description.
- **Meeting types per page:** for example "15-min call" or "1-hour cleaning estimate". Each type has its own length, location (phone, in person, video link), buffer time, minimum notice, how far ahead people can book, a daily limit, and questions for the person booking.
- **Weekly availability** for each page, plus days off.
- **The public page:** visitors pick a meeting type, a day and an open time shown in their own time zone, then enter their details and book. Open times automatically skip anything already on your calendar.
- **Emails from your business address:**
  - The person who booked gets a confirmation with a calendar invite file.
  - You get a notice in 3ʙɪ Mail.
  - Both of you get a reminder the day before.
  - Every email has links to cancel or reschedule.
- **Bookings list:** upcoming and past bookings, with cancel and reschedule.

**Not included:** Google Calendar sync and payments at booking (you chose standalone, no payments). Both can be added later.

## Something you'll need to do

- Add calendar.3bi.io as a domain in Project Settings → Domains. I'll give you the exact DNS record.
- 3bi.io is currently set as the app's main address, which forwards every other address to it. I'll make sure visiting calendar.3bi.io opens the calendar. If the forwarding stops that from working, you'll need to turn off "primary" on 3bi.io. I'll tell you if that's needed.

## Technical details

- **Same project, same backend.** Host-aware routing: on `calendar.*` hosts, `/` opens `/calendar`. The calendar app lives under `_authenticated/calendar/*` (views and settings). Public pages are `/book/$page`, `/book/$page/$type`, and `/booking/$token` (manage, cancel, reschedule), each with its own head metadata. In-app links between Mail and Calendar sit in the AppShell sidebar.
- **New owner-scoped tables, each with grants and row security:**
  - `calendars`
  - `calendar_events`: start, end, all-day flag, time zone, recurrence rule (RRULE), guests, `booking_id`
  - `booking_pages`: unique slug, `mailbox_id` for the sender, time zone
  - `booking_event_types`
  - `availability_rules`: weekly windows plus date overrides
  - `bookings`: guest info, answers, status, a hashed manage token
- **Public flow through unauthenticated server functions** that use the service client inside the handler:
  - `getBookingPage` returns only public fields.
  - `getOpenSlots` computes free slots from availability, buffers, notice, limits and busy events. It returns times only, never event details.
  - `createBooking` validates with zod and re-checks the slot inside a database function that holds a row lock, so two people can't book the same time.
  - `manageBooking` works by token.
- **Emails** go through the shared `send.server.ts` from the page's linked mailbox (its domain must be verified or partially verified), with an attached .ics invite. Reminders come from a cron-called route at `/api/public/booking-reminders`, protected by a secret header.
- **Recurring events** are expanded on the client for the visible date range using `rrule`. Edit and delete apply to the whole series in v1.
- `AGENTS.md` gets rules for host routing, the public booking boundary (slots only, no event details), and sending booking mail through the page's mailbox.
- **Verification:**
  - Signed in: create events and a booking page.
  - Signed out: book through the public page.
  - Confirm the event shows on the calendar, the confirmation sends from the domain address, and cancel works through the manage link.
  - Check on both desktop and phone layouts.
