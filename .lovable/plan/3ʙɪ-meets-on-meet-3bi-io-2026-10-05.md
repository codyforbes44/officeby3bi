# 3ʙɪ Meets on meet.3bi.io

A video meeting app inside the same suite as Mail, Calendar and Drive. It runs on LiveKit Cloud, lets guests join by link through a waiting room, saves recordings to Drive, writes AI notes, and adds a Meets link to Calendar events automatically.

## What you get

**Meetings**
- Start a meeting right away, or schedule one. Each meeting gets a short link like meet.3bi.io/abc-defg-hij.
- A personal room with a fixed link (meet.3bi.io/r/yourname).
- Before you join: check your camera, mic and speaker, blur or replace your background, and choose a display name.

**In the call**
- Video in a grid or speaker view. The layout adapts to the number of people and to phones.
- Screen share, with sound.
- Chat with links and files. Files are saved to the host's Drive.
- Raise hand, emoji reactions, and a list of who's in the call.
- Noise reduction, and a picture-in-picture mini view.
- Host controls: admit or deny people from the waiting room, mute or remove someone, lock the meeting, end it for everyone, and make another person a co-host.
- The call recovers on its own if the connection drops, and video quality adjusts to the network.

**Guests**
- Anyone with the link can join without an account. They wait until the host lets them in. Hosts can turn the waiting room off.

**Recording to Drive**
- The host starts and stops recording. Everyone sees a "Recording" badge.
- When the meeting ends, the video lands in a "Meet Recordings" folder in the host's Drive, ready to preview and share.

**AI notes**
- Live captions while you talk.
- After the meeting: the full transcript, plus an AI summary with decisions and action items. The summary is emailed to the host from their own domain address and saved next to the recording.

**Calendar link**
- New Calendar events and bookings can add a Meets link with one switch. It's on by default for bookings.
- The link appears in invites, reminder emails and the .ics file.

**Suite**
- A Meets item in the app menu, a Meets card on the 3bi.io homepage, and a public marketing page at /meet.

## What you need to do
1. Create a free LiveKit Cloud project, then paste three values when I ask: the server URL, the API key and the API secret.
2. Connect meet.3bi.io under Project Settings → Domains, the same way you did for calendar and drive.
3. Publish when it's ready.

## Build order
1. Database, LiveKit keys, join tokens and the waiting room.
2. Meeting lobby and the in-call screen.
3. Recording to Drive.
4. Captions, transcript, and AI summary.
5. Calendar and booking links, menu link, homepage card, marketing page.
6. Full test: a signed-in host plus a guest in a second browser.

## Technical details
- Packages: `livekit-client`, `@livekit/components-react`, `@livekit/components-styles`, `@livekit/track-processors`. Import them only in the browser, behind `ClientOnly` and a lazy import, so the live-site crash doesn't come back. On the server, `livekit-server-sdk` signs tokens with Web Crypto; check that it builds for the Worker, and if not, sign the JWT by hand with `jose`.
- Secrets: `LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET`.
- Tables (GRANT + RLS on each):
  - `meetings`: owner, code, title, scheduled times, waiting_room, locked, calendar_event_id
  - `meeting_participants`: identity, name, role, status (waiting / admitted / denied), user_id
  - `meeting_recordings`: egress_id, status, drive_item_id
  - `meeting_transcripts`: segments, summary, action_items
  - `personal_rooms`
- Joining: a public server function `requestJoin(code, name)` returns a guest ticket. The host admits it, live through realtime. Then `getJoinToken` issues a LiveKit token with permissions that match the person's role. Hosts get admin rights. Owner functions use `requireSupabaseAuth`.
- Webhook `/api/public/livekit-webhook`, checked with the LiveKit signature, handles room ended, participant left and recording finished. A finished recording is copied into the Drive bucket under `{owner_id}/` and gets a `drive_items` row.
- Recording: LiveKit composite recording to a file. It uploads to temporary storage, and the webhook moves it into Drive.
- Captions: each participant's browser speech recognition sends caption text over the LiveKit data channel. After the meeting, the recording's audio goes through the AI Gateway speech-to-text default model for the final transcript. The summary uses the chat default through `src/lib/ai.server.ts`. The email goes out through Resend from the host's verified domain.
- Calendar: `calendar_events.meeting_id` and a booking-type `add_meet_link` flag. `create_booking` and the event editor create the meeting. The link is added to the email and .ics templates in `booking.server.ts`.
- Host routing: `meet.*` hosts go from `/` to `/meet`, the same way as the calendar and drive subdomains. Pages: `_authenticated/meet.index.tsx` (dashboard), `/m/$code` (public lobby and call), and `/meet` (marketing page with its own head() tags).
- Record the Meets rules in `src/lib/AGENTS.md`.

## Limits to know
- LiveKit charges for usage beyond its free tier. Recording and transcription add AI and LiveKit costs.
- Live captions depend on the browser: they work in Chrome, Edge and Safari, and fall back to post-meeting notes elsewhere.
