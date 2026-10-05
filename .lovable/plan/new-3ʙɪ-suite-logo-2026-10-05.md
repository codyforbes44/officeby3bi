# New 3ʙɪ suite logo

## Why
The current logo is a lime-green envelope from when the app was Mail-only. It no longer matches the Electric Cyan look and doesn't represent the full suite (Mail, Calendar, Drive, Meets, Maps).

## What I'll do
1. Design two distinct logo ideas in Electric Cyan (charcoal #070B0E, cyan #35D9E8, white #F1F7F8):
   - A: a bold geometric symbol built from the "3" — one shape that suggests connected apps, readable at tiny sizes.
   - B: a rounded app-tile symbol with a modular grid/spark that hints at five apps working together.
2. Check each at real sizes (browser tab, header, phone home screen) and fix any defects.
3. Show you both side by side to pick one.
4. After you choose, apply it everywhere:
   - Site header and footer (public pages)
   - Signed-in app sidebar and phone header
   - Sign-in page
   - Browser tab icon and phone/desktop install icons (including the Android "maskable" version with safe padding)
5. Keep the "3ʙɪ" text next to the symbol in the header exactly as it is today.

## Technical details
- Generate with premium image model; transparent PNG for header use, solid charcoal versions for app icons.
- Replace `src/assets/logo-icon.png`; regenerate `public/favicon.png`, `favicon.ico`, `apple-touch-icon.png`, `icon-192/512.png`, `icon-maskable-192/512.png` by resizing the chosen artwork (PIL), and bump the manifest/icon cache version.
- No layout or behavior changes. Share images are left as they are.
- Note: output is PNG, not an editable vector file.
