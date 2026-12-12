# 2. Architecture

## Stack
- Next.js 16 (App Router, Turbopack), React 19, TypeScript, CSS Modules.
- `next/font/google` (`vietnamese` subset); each template loads its own fonts.
- `next/image` for photos (local photos in `public/` and photos on `*.public.blob.vercel-storage.com`).
- `next/og` (satori) for the preview image. Satori caveats: no `border-style: dotted`, and a div with several children must be `display:flex`.
- `@vercel/blob` stores the content and photos edited by the admin.
- `qrcode` generates per-guest QR codes in the browser.

## Folder layout
```
app/
  page.tsx              The card (/). Reads the guest from the link, picks a template, renders it + the Change template button
  TemplateSwitcher.tsx  "Change template" button + picker sheet (changes ?m= in the URL)
  og/route.tsx          1200x630 preview image (kraft envelope with the guest's name)
  calendar.ics/route.ts .ics calendar file (iPhone Calendar, Outlook...) built from the saved admin content
  admin/
    layout.tsx          Fonts + shared shell, force-dynamic, noindex
    login/              Login page
    (protected)/layout.tsx  Requires login for every page inside
    (protected)/page.tsx    /admin = link generator (Generator.tsx), each guest gets a QR code (GuestQr.tsx)
    (protected)/content/    /admin/content = form to edit content and photos (Editor.tsx)
    actions.ts          Server actions: login, logout, save
    api/upload/route.ts Issues Blob upload tokens (or saves locally when running on your machine)
lib/
  invite.ts       DEFAULT content (used until something is saved in admin) + the Invite type
  content.ts      getInvite() / saveInvite() / normalize(): read, write and sanitise content
  auth.ts         Admin password, session cookie
  guest.ts        Encode / decode the guest's name in the link
  view.ts         buildView(guest, invite) -> InviteView (display data shared by all templates)
  calendar.ts     Calendar event: Google Calendar link + .ics file contents
  hooks.ts        useCountdown, useEnvelope (client)
  templates-meta.ts  Template list (id, name, description, colour) = rotation order; legacy id mapping
  site.ts         Base URL for Open Graph
templates/
  index.ts        Template registry (dynamic import) + getTemplate(id, fallback)
  film/ diary/ mixtape/ terminal/ boarding/ schoolyard/ timetable/ cute/   One component per template, accepting { view: InviteView }
  shared/         Pic (next/image or an empty frame), icons, AddToCalendar (Add to calendar button)
public/photos/test/   Thanh Duy's test photos (9 photos from Drive Img_test)
assets/               TTF fonts for the /og image (DancingScript, Fraunces, Inter)
```

## Rendering flow
1. `app/page.tsx` receives `searchParams` and calls `getInvite()` (reads Blob, falls back to `lib/invite.ts`).
2. `guestFromParams()` reads the guest from `?to=` or from `?title=&name=` (legacy `?xh=&ten=`).
3. Template priority: `?m=` (legacy `?mau=`) > template inside the token > `invite.template`. Old ids are mapped by `normalizeTemplateId()`.
4. `buildView(guest, invite)` precomputes the date and time (Asia/Ho_Chi_Minh), the Google Calendar link, the `.ics` link, Maps, and the invitation text with `{guest}` filled in.
5. Renders the template component + `TemplateSwitcher`.
6. `generateMetadata` sets the title ("Thư mời {guest} · Tốt nghiệp {name}") and the image `/og?t=<template>&to=<token>`.

`/` and `/og` are dynamic (they read the latest content on every request). `/og` is CDN-cached for 1 hour.

## Guest link format
- `?to=` + base64url(UTF-8 `"honorific|name|template"`), e.g. `anh|Tuấn|film`. The template may be empty.
- Hand-typed link: `?title=anh&name=Tuấn&m=schoolyard` (legacy `?xh=anh&ten=Tuấn&mau=...` still works).
- Names go through `clean()`: NFC, control characters and `|` removed, at most 60 characters. React escapes them when rendering.
- Anyone who edits the link can change the displayed name. Acceptable for an invitation sent to friends.

## Old paths and ids
Links already sent to guests must keep working. `next.config.ts` redirects (308) the old Vietnamese paths: `/tao-link` → `/admin`, `/admin/dang-nhap` → `/admin/login`, `/admin/thong-tin` → `/admin/content`, `/lich.ics` → `/calendar.ics`. Old template ids inside tokens, `?m=` or saved content are mapped: `nhatky` → `diary`, `chuyenbay` → `boarding`, `santruong` → `schoolyard`, `tkb` → `timetable`, `dethuong` → `cute`. Removed templates (`bao`, `apphich`) fall back to the default template.

## Adding a template
Create `templates/<id>/` with a component accepting `{ view: InviteView }`, register it in `templates/index.ts` and `lib/templates-meta.ts`.
Calendar button: use `<AddToCalendar links={view.links}>…</AddToCalendar>` (from `templates/shared/AddToCalendar`) instead of writing `<a href={links.calendar}>` yourself. It renders an `<a>`, so it still picks up the template's button bar style (`.bar a`); pass `className` if needed.

The original mockups of the first 4 templates are in the project folder `ux/templates/*.html` (preview: https://claude.ai/artifact/DFi1hyQk9qf24HHgVneX9Q).

## Add to calendar
The "Add to calendar" button on every template opens a picker with 3 options; the one that fits the guest's device goes first:
- **Google Calendar** (Android, desktop): a `calendar.google.com/calendar/render` link.
- **iPhone / iPad Calendar**: opens `/calendar.ics` directly in Safari; iOS shows the "Add to Calendar" sheet.
- **Outlook, other calendars**: downloads the same `/calendar.ics` file (`download` attribute).

Times in the file are UTC (`DTSTART:20270108T010000Z` = 08:00 Vietnam time); calendars convert to the device's time zone. The UID is stable, so adding it again updates the existing event. There is a reminder 1 day before. The `.ics` link carries `?v=<start time>` so changing the date in admin changes the link. Zalo/Messenger in-app browsers on iPhone may fail to add `.ics` files; the picker tells the guest to open it in Safari.

## Per-guest QR codes
On `/admin` every link has a QR code (generated in the browser with the `qrcode` library, no external service). "Download QR" saves a 1080x1290 PNG: a large QR code, the guest's name and a "scan to open" line, for printing on paper cards. In the "Many people" and "Recently created" tables, the **QR** button on each row opens that guest's code.

## Template notes
- **film** (Film roll): a kraft envelope that opens (state kept in sessionStorage), a running film strip, the main polaroid, an invitation ticket with the guest's name, a countdown, a polaroid board (first 5 photos, `wide` spans the row, with a lightbox), a letter. On desktop, 4 decorative polaroids on the sides (photos 6 to 9).
- **diary** (Diary): grid paper, cut-out photos, stickers, sticky notes.
- **mixtape** (Mixtape): a cassette tape (a div with role=button, not `<button>`, which shifts the label), tracklist, VHS frame.
- **terminal** (Terminal): a dark terminal window; each command (`whoami`, `sudo invite --guest`, `git log`...) prints part of the card, block by block. Memories are `ls ~/ky-niem/` (first 6 photos, file names made from the captions).
- **boarding** (Boarding pass): a boarding pass from Student to Bachelor; the guest is the passenger; seat and barcode are derived from the guest's name. A split-flap departure board counts down; memories are swipeable postcards (first 6 photos).
- **schoolyard** (Schoolyard): flame-tree season: blue sky, sun, falling petals (off with reduced motion), a "schoolyard notice board" for the details, first 6 photos, a yearbook note.
- **timetable** (Timetable): a pastel timetable: the guest's name on a notebook label, a Mon to Sun strip with the event day in red, a playful report card using the portrait as the ID photo, first 4 photos, a red-ink note like a teacher's comment.
- **cute** (Cute): pastel candy colours, a waving chick in a graduation cap (SVG). It opens with a gift box labelled with the guest's name; tapping opens the card (remembered for the session, with a "wrap it again" button). First 6 photos in assorted rounded frames.
- Removed: **bao** (Newspaper) and **apphich** (Poster) at Thanh Duy's request (2026-12-12). Old links with `m=bao`/`m=apphich` fall back to the default template.
