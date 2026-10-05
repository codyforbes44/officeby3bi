# Fix the live site "500 / This page didn't load" error

## What we know
- Every live address (3bi.io, mail-3bi.lovable.app and the subdomains) returns a 500 error page.
- The preview works fine, so the app code runs in development but crashes in the published (production) version.
- The cause is not confirmed yet.

## Steps
1. Build the production version locally and run it the way the live server does, then load the homepage to reproduce the 500 and capture the real error message.
2. Fix the cause it shows. Likely suspects: a library that only works in development (Node-only package pulled into the server bundle, such as the Drive upload/zip helpers, rrule, or date-fns-tz), or a setting read at load time instead of per request.
3. Re-run the production build locally and confirm the homepage, /mail/inbox, /calendar and /drive load with no error.
4. Ask you to press Publish, then check 3bi.io, calendar.3bi.io and drive.3bi.io respond normally.

## Technical details
- Reproduce with `vite build` + the Worker runtime preview; read the server stack trace.
- If a server module imports a Node-only package, move it behind a dynamic import inside the handler or swap for an edge-safe alternative.
- If the error is env-related, move `process.env` reads into handlers.
