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
  Landing.tsx           Public home page for visitors without a guest link: features, live samples of every style, "Request an account" email (lib/landing.ts)
  demo/[template]/      /demo/<style> = sample invitation with made-up content and flat illustrations (lib/demo.ts); ?embed=1 = gallery thumbnail;
                        ?name= = greet the visitor by the name typed on the home page (letters only, 24 chars, never stored, no guest layer)
  page.tsx              The card (/). Reads the guest from the link, picks a template and a language, renders it + the two buttons
  GuestLayer.tsx        Everything over the invite: button row (Reply, Today, chat, Zalo/Messenger/phone) in the template's colours
                        (lib/guest-theme.ts), hint bubble with an arrow, wishes rising like live-stream comments, chat note,
                        open beacon; ping() in reply-actions.ts on every live signal, or every 20 s without one
  ReplySheet.tsx        Reply sheet for signed guest links: RSVP, wishes, chat, meeting spots
  api/checkin/route.ts  Check-in photo upload (signed link, ceremony day only, JPEG/PNG/WebP up to 4 MB)
  reply-actions.ts      Public server actions: sendRsvp, sendMessage, markOpened (each verifies the signed token)
  LanguageSwitcher.tsx  "EN / VI" button (only when invite.en.on): saves the choice in the "lang" cookie and renders the page again
  frame/route.ts        An owner's imported HTML design for one guest, own strict CSP (shown by CustomFrame.tsx in a sandboxed iframe)
  og/route.tsx          1200x630 preview image with the guest's name; one design per template in og/styles.tsx
  admin-preview/        Live preview iframes for /admin/content and /admin/recap (recap/), login required, outside /admin so admin styles don't leak
  calendar.ics/route.ts .ics calendar file (iPhone Calendar, Outlook...) built from the saved admin content
  favicon.ico, icon.png, apple-icon.png  Site icon (gold-leaf wax seal with "Killig"), picked up by Next.js automatically
  admin/
    layout.tsx          Fonts + shared shell, force-dynamic, noindex
    login/              Login page
    (protected)/layout.tsx  Requires login for every page inside
    (protected)/page.tsx    /admin = link generator (Generator.tsx), each guest gets a QR code (GuestQr.tsx)
    (protected)/stats/      /admin/stats = per-guest opens, reply, guestbook and photo counts, plus totals (server component)
    (protected)/guestbook/  /admin/guestbook = hide, show again or delete wishes (Moderation.tsx)
    guestbook-actions.ts  Server actions for moderation (login required)
    (protected)/checkins/   /admin/checkins = check-in photos (Photos.tsx), delete; checkin-actions.ts
    api/checkin/[id]/   Admin-only photo route: redirects to a 60-second signed Supabase link, or sends the local file
    (protected)/content/    /admin/content = form to edit content and photos (Editor.tsx)
    (protected)/design/     /admin/design = import an own HTML invitation (DesignAdmin.tsx), share it, use community templates; see 03
    (protected)/gallery/    /admin/gallery = main admin reviews shared templates (Review.tsx)
    actions.ts          Server actions: login, logout, save
    guest-actions.ts    Server actions for the guest list: createGuests, loadGuests, removeGuest (login required)
    (the admin menu has its own EN / VI button using the same "lang" cookie)
    api/upload/route.ts Issues Blob upload tokens (or saves locally when running on your machine)
lib/
  invite.ts       DEFAULT content (used until something is saved in admin) + the Invite type
  content.ts      getInvite() / saveInvite() / normalize(): read, write and sanitise content
  auth.ts         Admin password, session cookie
  i18n.ts         Languages (vi default, en), pickLang(), tr(), shared guest-facing strings (common)
  admin-dict.ts   Admin page strings in both languages; admin-lang.ts reads the admin's language from the cookie
  guest.ts        Encode / decode the guest payload (honorific, name, template, lang, id); safe on the client
  guest-link.ts   Server only: sign and verify guest tokens (GUEST_LINK_SECRET), guestFromParams()
  store.ts        Server only: guests, RSVPs, guestbook messages, opens and check-in photos in Supabase (REST + Storage via fetch), or .data/ locally
  contact.ts      Owner's Zalo / Messenger / phone: clean the admin's input and build the links
  checkin.ts      Check-in window: from midnight on the ceremony day (Vietnam time) to the end of the next day
  view.ts         buildView(guest, invite, lang) -> InviteView (display data shared by all templates, already in the chosen language)
  calendar.ts     Calendar event: Google Calendar link + .ics file contents
  hooks.ts        useCountdown, useEnvelope (client)
  templates-meta.ts  Template list (id, name, description, colour) = rotation order; legacy id mapping
  site.ts         Base URL for Open Graph
supabase/
  schema.sql      Tables to create once in the Supabase SQL Editor (RLS on, no policies: only the server key can read or write)
templates/
  index.ts        Template registry (dynamic import) + getTemplate(id, fallback)
  film/ diary/ mixtape/ terminal/ boarding/ schoolyard/ timetable/ cute/ trailer/ viewfinder/ neon/   One component per template, accepting { view: InviteView },
                  plus text.ts with that template's fixed strings as { vi, en }
  telegram/ album/ vinyl/ typewriter/ library/ ticket/ clapper/ silent/ drivein/ storyboard/ ide/ pixel/ blueprint/ retroos/ circuit/
  waxseal/ stamps/ darkroom/ award/ chat/
                  The 2026-12-28 batch: built from templates/shared/Kit.tsx (see "Adding a template"), strings inline as { vi, en } pairs
  shared/Kit.tsx  Shared sections (Details, Countdown, Album, Letter, Bar, Portrait) + their vi/en words; each template styles them with its own CSS module
  shared/         Pic (next/image or an empty frame), icons, AddToCalendar (Add to calendar button)
public/photos/test/   Thanh Duy's test photos (9 photos from Drive Img_test)
assets/               TTF fonts for the /og image (DancingScript, Fraunces, Inter, JetBrains Mono, Baloo 2; all with Vietnamese glyphs)
scripts/build-icons.py  Regenerates the site icons with Pillow (python3 scripts/build-icons.py <fonts_dir> app/);
                      needs Great Vibes and Cinzel from Google Fonts in <fonts_dir> (not committed)
```

## Rendering flow
0. Without a verified guest link and when the visitor isn't the logged-in owner, `app/invite-page.tsx` renders `Landing` instead of the invite (no invite content is read).
1. `app/page.tsx` receives `searchParams` and calls `getInvite()` (reads Blob, falls back to `lib/invite.ts`).
2. `guestFromParams()` (`lib/guest-link.ts`) reads the guest from a signed `?to=` token. A missing, unsigned or tampered token gives no guest (generic greeting). On a developer's machine only, `?title=&name=` (legacy `?xh=&ten=`) also works.
3. Template: the one inside the token if the invite has everything that style shows (`gapsFor` in `lib/requirements.ts`), otherwise `invite.template`. Guests can't change it; `?m=` (legacy `?mau=`) only works for the logged-in owner, to try a style. Old ids are mapped by `normalizeTemplateId()`.
4. Language priority: `?lang=` > the `lang` cookie (set by the language button) > the language inside the token > Vietnamese.
5. `buildView(guest, invite, lang)` swaps in the English content where the language is English, then precomputes the date and time (Asia/Ho_Chi_Minh), the Google Calendar link, the `.ics` link, Maps, and the invitation text with `{guest}` filled in.
6. Renders the template component + `GuestLayer` (language button when the invite has English; button row and hints for signed links; rising wishes for guests and the logged-in owner).
7. `generateMetadata` sets the title and description in the chosen language (`common[lang].meta`) and the image `/og?t=<template>&to=<token>` (plus `&lang=en` in English).

`/` and `/og` are dynamic (they read the latest content on every request). `/og` is CDN-cached for 1 hour.

## Recap after the ceremony (`lib/recap.ts`)
- `invite.recap` (part of the invite content, edited at `/admin/recap`): mode (`off` / `auto` / `on`), thank-you note (`{guest}` filled in), recap style, show names, include wall photos, cover, photos `{id, path, caption, hidden}`.
- When it is on (`recapActive`: `on`, or `auto` from midnight Vietnam time after the ceremony day once at least one photo is shown), the invite page renders `app/Recap.tsx` instead of the template. `?invite=1` shows the invitation again; the owner previews with `?recap=1` any time.
- Data (`lib/recap-data.ts`): numbers (invited, opened, said yes, people incl. companions, checked in, wishes, photos), the owner's photos, guests' check-in photos only if `shared && approved` (and the owner left "wall" on), approved wishes, names of guests who said yes or checked in (only with "show names"), and the guest's own wishes and check-in photos.
- Photos: the owner's ceremony photos are shrunk in the browser (2000px JPEG, no EXIF/GPS), uploaded one at a time to `/admin/api/recap`, stored in the private `checkins` bucket under `_recap/<owner>/` (guest ids never start with `_`) and served by `/api/recap/<id>?to=&u=`: guests only while the recap is on and never hidden photos, as a Supabase link that expires after an hour. `/api/photo/<id>` now also serves a guest their own check-in photos. `&raw=1` on these routes sends the bytes so the video canvas isn't tainted.
- One look per template: `[data-style=<template>]` rules in `app/recap.module.css` (film perforations, polaroid with tape, VHS, terminal window, ticket notches, schoolyard sun, notebook page, candy frame, letterbox, viewfinder brackets, neon glow) on top of the theme tokens of `app/themes.css`. `recap.style` overrides it; owners with an imported HTML design pick it there.
- Video (`app/recap-video.ts`): a 1080x1920 canvas recorded in real time with `MediaRecorder` (MP4/H.264 where the browser can, else WebM), edited like a short-form recap and laid on the music's beat grid: a fast photo montage (a cut every half beat), the title slamming in on the hit with confetti, then one shot per photo (max 16) mixing full-bleed photos (Ken Burns + beat pulse), the template's own frame, a two-photo split and dropping polaroids, with punch-in / flash / whip / glitch transitions, story progress bars, live badge, wishes popping in like live comments and floating hearts; the numbers slam in with a count-up; the outro writes the thank-you note word by word over the photos. About 20-45 s; nothing leaves the device.
- Music (`app/recap-music.ts`): composed in the browser with WebAudio (`OfflineAudioContext`), so there is no licence to worry about: three moods (upbeat 122 BPM, chill lo-fi 88 BPM, emotional piano 76 BPM), arranged to the video's sections (build, riser + impact on the hit and the drop, full drums under the photos, outro fade). The guest can also pick their own audio file, which stays on the device (fades out at the end), or no music. The track is mixed into the recording through a `MediaStreamAudioDestinationNode` and the animation runs on the audio clock so picture and sound stay in sync; if the browser blocks sound, the video is made silent and the page says so. "Listen" plays a short sample of each mood.
- Deleting: removed photos are deleted from the bucket after the save; a purged account's recap photos go with it; a friend renaming their graduate (which wipes guests) also drops recap photos.

## Guest link format
- `?to=<payload>.<sig>`. The payload is base64url(UTF-8 `"honorific|name|template|lang|id"`), e.g. `anh|Tuấn|film||7ab8fwTK`. Empty fields at the end are dropped; the language is only added for English. `id` is the guest's id in the guest list.
- `sig` is the first 12 characters of base64url(HMAC-SHA256(`GUEST_LINK_SECRET`, `"kg-guest-v1|" + payload`)), compared in constant time. Tokens without an id are rejected.
- Links are only made in `/admin`: the server saves the guest, then signs the link. Old unsigned links (made before signing) now show the generic greeting and need to be made again (the generator offers to remake the ones it remembers).
- Deleting a guest removes them from the list but does not invalidate a link already sent (the signature stays valid). Changing `GUEST_LINK_SECRET` invalidates every link.
- On a developer's machine, without `GUEST_LINK_SECRET`, a fixed throwaway key is used, and hand-typed `?title=anh&name=Tuấn&m=schoolyard` (legacy `?xh=&ten=&mau=`) still works. Production never does either.
- Names go through `clean()`: NFC, control characters and `|` removed, at most 60 characters. React escapes them when rendering.
- The preview image `/og` also verifies the token, so a forged link gets the generic image.

## Replies (RSVP, guestbook, opens)
- Only for signed links whose guest still exists, and only when storage is available; otherwise the invite shows as before.
- A "Reply" pill joins the language and style pills at the top right (icon only under 400px). It opens a sheet: "I'll be there" / "Sorry, I can't make it", the number of people coming with them (0 to 10), then the guestbook.
- RSVP: one row per guest, replaced when they change their mind.
- Bulk delete: the guest list's "Select to delete" mode swaps the sent circles for checkboxes; "Select all shown" follows the search and filter. `removeGuests` → `deleteGuests` (lib/store.ts) deletes only the owner's guests, 200 per request, with their replies, wishes, chat and check-in photos.
- Open links (admin > Send invites > "Open link"): one link posted for many people (Facebook, a group chat). It is a guest row with `guests.via = '*'` whose name is the greeting ("các bạn"). Its RSVP form also asks for the person's name; `joinOpen` (app/reply-actions.ts) then makes them a guest of their own (`via` = the open link's id) with the open link's template and language, saves their RSVP, and returns their own signed link. The browser keeps it (`kg.open.<sig>` in localStorage) and switches to it, so changing the answer updates the same row and wishes/chat carry their name; opening the open link again on that device lands on their own link. An open link itself can't send wishes, chat, "I'm at" or photos (`personOf` in lib/guest-access.ts) and has no day hub. `listGuests` leaves open links out unless asked (`withOpen`), so stats, the day page and the recap count people only. Spam: a hidden honeypot field, the `join` rate limit (20 a minute per link, 8 per 10 minutes per IP) and at most 500 people per open link. Needs `guests.via` from supabase/schema.sql; until then making an open link shows "run schema.sql again".
- Guestbook: at most 5 messages per guest, 500 characters each. Wishes show at once (stored with `approved = true`) and rise over the card for guests with a signed link and for the logged-in owner on their own invite. The owner can hide (`approved = false`) or delete them in `/admin/guestbook`. Wishes written before this change that were never approved stay hidden until shown again there.
- Opens: the sheet component calls `markOpened` once per browser tab (sessionStorage), so link-preview bots (no JavaScript) and reloads don't count. The admin's own visits (admin cookie) are skipped. Stored as first open, last open and count.
- Guests are told about open tracking: a small line at the bottom of the invite and in the sheet ("This card notes when you open your link, so Thanh Duy knows you've seen it.").
- Contact buttons: Zalo (`zalo.me/<number>`), Messenger (`m.me/<username>`) and Call (`tel:`), from `invite.contacts` edited at `/admin/content`. Shown in the sheet for signed links only, so the owner's number isn't on the public page. They work even before Supabase is set up.
- Check-in: during the check-in window the sheet starts with "Check in today". The phone shrinks the photo to 1600px JPEG (stripping EXIF/GPS) and posts it to `/api/checkin`, which checks the signature, the window (the admin is always allowed, to test), the type, the first bytes and the size, then stores it in the private `checkins` bucket. At most 10 photos per guest.
- Strings live in `common[lang].reply` (`lib/i18n.ts`).

## Live updates (Supabase Realtime)
- After a guest or the owner writes something (RSVP, wish, chat, check-in photo, "I'm at"), the server action calls `signal(owner, kinds, guestId)` (`lib/live.ts`). After the response it POSTs a tiny `ping` (no names, no text) to Supabase Realtime's REST broadcast endpoint with the secret key.
- Kinds: `wish` (guestbook changed), `day` (photo wall or meeting spots changed), `guest` (one guest's chat changed), `admin` (anything the admin menu counts). The channel name is `kg:` + the first 32 hex characters of sha256(`salt|kind|owner|guestId`); the salt is a random value in the `rt_salt` table that only the server can read, so channel names can't be guessed.
- Pages get a `LiveConfig` (project URL, publishable key, their channel names) from the server: guests with a signed link and the owner on their invite (`app/invite-page.tsx`), the admin in `app/admin/(protected)/layout.tsx`. `useLive(kind, refresh)` in `lib/live-client.tsx` (loads `@supabase/realtime-js` lazily, one shared socket and one channel per name) calls `refresh` within about a second of a ping and once after a reconnect.
- Fallback: while a channel is connected, parts poll only every 60 s as a safety net; when it isn't (no `SUPABASE_PUBLISHABLE_KEY`, Realtime down, a network that blocks WebSockets) they keep their old intervals (chat 5 s, ceremony day 20 s, wishes 20 s, admin menu 30 s).
- The data itself still only travels through the site's server actions, which check the signed link or the admin session as before.

## Push notifications (Web Push, admin only)
- The bell in the admin menu asks for notification permission, registers `public/admin-sw.js` (scope `/admin`, no fetch handler), subscribes the device with the site's VAPID public key and saves it with `subscribePush` (`app/admin/push-actions.ts`) in `push_subs` under the logged-in owner. Turning the bell off unsubscribes and deletes the row. With push on, the admin page stops showing its own in-page notifications (no doubles); the badges still update live.
- `notifyOwner(owner, kind, who, text)` (`lib/push.ts`) runs after the response when a guest sends an RSVP, a wish, a chat message or a check-in photo (not when the owner tries their own invite). It sends to every device of that owner in the language the device was set up in, with a tag per kind (per guest for chat) so bursts replace one notification. A tap opens the matching admin page. Devices the push service reports gone (404/410) are deleted. A purged account's devices are deleted with its data.
- VAPID keys: `VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY` on Vercel if set; otherwise the server makes a pair once and keeps it in `push_keys` (server only). `VAPID_SUBJECT` defaults to the site's URL.
- iPhone / iPad (iOS 16.4+): Safari only allows Web Push for a site opened from the Home Screen. The admin pages have a manifest (`public/admin.webmanifest`, start `/admin`) and Apple web-app tags; in Safari the menu shows how to add it, and the bell works once opened from the icon.
- "Send a test notification" appears under the bell once push is on.

## Languages (Vietnamese and English)
- English is optional per invite (`invite.en.on`, a switch in the English section of `/admin/content`). Off: the page is always Vietnamese, the EN / VI button is hidden and the link page offers no English links. Content saved before the switch existed counts as on if any English text was written.
- Everything guests see is in both languages. Vietnamese is the default; the "EN / VI" button switches and the choice is remembered for a year (cookie `lang`). `?lang=en` in a link forces English for that visit.
- Fixed strings: shared ones in `lib/i18n.ts` (`common`: switch buttons, countdown units, calendar picker, page title, preview image), per-template ones in `templates/<id>/text.ts`. Use them with `const t = tr(text, view.lang)`.
- Content the admin edits has an English copy in `invite.en` (degree, school, ceremony name, city, venue, address, invitation, letter, contact button, share message) plus `captionEn` per album photo. An empty English field falls back to the Vietnamese text.
- In English the guest is named without the Vietnamese honorific (`guestNameEn()`: "anh Tuấn" becomes "Tuấn", "cả nhà" becomes "everyone"); without a name it is "Friend" / "you". Dates use the `en-GB` locale.
- The admin can pick the language of each guest's link (it goes into the token) and gets the English share message for English links. Maps always search the Vietnamese address.
- When adding text to a template, add it to both `vi` and `en` in its `text.ts`, never as a literal in the component.

## Old paths and ids
Links already sent to guests must keep working. `next.config.ts` redirects (308) the old Vietnamese paths: `/tao-link` → `/admin`, `/admin/dang-nhap` → `/admin/login`, `/admin/thong-tin` → `/admin/content`, `/lich.ics` → `/calendar.ics`. Old template ids inside tokens, `?m=` or saved content are mapped: `nhatky` → `diary`, `chuyenbay` → `boarding`, `santruong` → `schoolyard`, `tkb` → `timetable`, `dethuong` → `cute`. Removed templates (`bao`, `apphich`) fall back to the default template.

## Adding a template
Create `templates/<id>/` with a component accepting `{ view: InviteView }` and a `text.ts` with its strings as `{ vi, en }` (add `labelEn`/`descEn` in `lib/templates-meta.ts` too), register it in `templates/index.ts` and `lib/templates-meta.ts`.
Also add it to `lib/requirements.ts` (`TEMPLATE_NEEDS`), `lib/guest-theme.ts`, `app/themes.css` + `app/theme-fonts.ts` (admin theme), `app/og/styles.tsx` (preview image) and `app/og/poster/Poster.tsx` (9:16 poster). The quickest start is `templates/shared/Kit.tsx`: write the template's own hero and intro, then reuse `Details`, `Countdown`, `Album`, `Letter` and `Bar`, and style their class names (`panel`, `count`, `album`, `note`, `sig`, `bar`, `go`, `h2`, `blank`) in the template's CSS module. Give images `height:auto`: next/image sets a height attribute that otherwise beats `aspect-ratio`.
Calendar button: use `<AddToCalendar links={view.links} lang={view.lang}>…</AddToCalendar>` (from `templates/shared/AddToCalendar`) instead of writing `<a href={links.calendar}>` yourself. It renders an `<a>`, so it still picks up the template's button bar style (`.bar a`); pass `className` if needed.

The original mockups of the first 4 templates are in the project folder `ux/templates/*.html` (preview: https://claude.ai/artifact/DFi1hyQk9qf24HHgVneX9Q).

## Add to calendar
The "Add to calendar" button on every template opens a picker with 3 options; the one that fits the guest's device goes first:
- **Google Calendar** (Android, desktop): a `calendar.google.com/calendar/render` link.
- **iPhone / iPad Calendar**: opens `/calendar.ics` directly in Safari; iOS shows the "Add to Calendar" sheet.
- **Outlook, other calendars**: downloads the same `/calendar.ics` file (`download` attribute).

Times in the file are UTC (`DTSTART:20270108T010000Z` = 08:00 Vietnam time); calendars convert to the device's time zone. The UID is stable, so adding it again updates the existing event. There is a reminder 1 day before. The `.ics` link carries `?v=<start time>` so changing the date in admin changes the link. Zalo/Messenger in-app browsers on iPhone may fail to add `.ics` files; the picker tells the guest to open it in Safari.

## Per-guest QR codes
On `/admin` every link has a QR code (generated in the browser with the `qrcode` library, no external service). "Download QR" saves a 1080x1290 PNG: a large QR code, the guest's name and a "scan to open" line, for printing on paper cards. In the "Many people" and "Recently created" tables, the **QR** button on each row opens that guest's code.

## Opening screens (intros)
Every template opens with its own themed screen before the card; the guest taps (or presses Enter) to open it. Film and cute draw theirs inside the card component; all the others use `templates/<id>/Intro.tsx` + `intro.module.css` inside the shared shell `templates/shared/Intro.tsx` (full-screen overlay, `data-phase="closed|opening"` for the CSS, fades out at the end). The opened state is kept per session through `useEnvelope`, and reduced motion skips the animation.
- diary: a closed notebook with the guest's name on a label; the cover flips open.
- mixtape: a cassette player; PLAY spins the reels.
- terminal: an ssh login types itself out; Enter runs `./open_invite.sh` and the screen collapses like a CRT.
- boarding: the boarding pass is scanned at the gate, gets a BOARDED stamp and flies up.
- schoolyard: the school bell rings and the gate swings open, petals fall.
- timetable: a folded note passed in class unfolds.
- trailer: a title card billing the guest, then a 3-2-1 film leader countdown.
- viewfinder: an out-of-focus camera screen; the shutter locks focus, the iris closes with a flash.
- neon: an unlit neon sign with the guest's name; the switch makes it flicker on.
- telegram: an envelope with the guest's name typed onto a tape; the flap flips open.
- album: a leather album tied with a ribbon and a label with the guest's name; the ribbon slips off and the cover swings open.
- vinyl: a turntable with the guest's name on the record label; the tonearm drops and the record spins up.
- typewriter: a sheet in a typewriter types "Dear <guest>,"; the sheet is pulled out.
- library: a card-catalogue drawer with a brass label; the drawer slides out and the card rises.
- ticket: an admission ticket under a spotlight; the stub tears off and a curtain closes over it.
- clapper: a chalked clapperboard; the sticks snap shut and "Action!" pops.
- silent: a film leader counting 5, then 3-2-1 with the sweeping hand.
- drivein: a dark marquee with the guest's name; the bulbs switch on one by one.
- storyboard: a sketchbook cover; it flips up like a page.
- ide: a terminal runs `npm run invite`, a progress bar fills, "Compiled for <guest>".
- pixel: a title screen with PRESS START and the guest as Player 2; the screen flashes.
- blueprint: a drawing unrolls and its lines draw themselves; it zooms in.
- retroos: a CRT boot screen with the guest as the user; it collapses to a line like an old monitor.
- circuit: a power switch on a dark board; current runs along the traces and the LEDs light.
- waxseal: a hand-addressed envelope; the wax seal cracks in two and the flap lifts.
- stamps: a magnifier drifts over a stamp issued in the guest's name; the postmark thumps down.
- darkroom: blank photo paper in the tray under red light; the tray rocks and the guest's name develops.
- award: "And the guest of honour is…"; the gold envelope opens and the name card rises.
- chat: a lock screen with a new-message notification from the graduate; it slides up into the thread.
The admin Send invites page shows the chosen template's real intro in a phone frame (`app/admin/IntroPreview.tsx`, an iframe of `/admin-preview` that gets `{template, prefix, name, lang, intro}` and remounts the card on each change; "Replay" shows it again).

## Template notes
- **film** (Film roll): a kraft envelope that opens (state kept in sessionStorage), a running film strip, the main polaroid, an invitation ticket with the guest's name, a countdown, a polaroid board (first 5 photos, `wide` spans the row, with a lightbox), a letter. On desktop, 4 decorative polaroids on the sides (photos 6 to 9).
- **diary** (Diary): grid paper, cut-out photos, stickers, sticky notes.
- **mixtape** (Mixtape): a cassette tape (a div with role=button, not `<button>`, which shifts the label), tracklist, VHS frame.
- **terminal** (Terminal): a dark terminal window; each command (`whoami`, `sudo invite --guest`, `git log`...) prints part of the card, block by block. Memories are `ls ~/ky-niem/` (first 6 photos, file names made from the captions).
- **boarding** (Boarding pass): a boarding pass from Student to Bachelor; the guest is the passenger; seat and barcode are derived from the guest's name. A split-flap departure board counts down; memories are swipeable postcards (first 6 photos).
- **schoolyard** (Schoolyard): flame-tree season: blue sky, sun, falling petals (off with reduced motion), a "schoolyard notice board" for the details, first 6 photos, a yearbook note.
- **timetable** (Timetable): a pastel timetable: the guest's name on a notebook label, a Mon to Sun strip with the event day in red, a playful report card using the portrait as the ID photo, first 4 photos, a red-ink note like a teacher's comment.
- **cute** (Cute): pastel candy colours, a waving chick in a graduation cap (SVG). It opens with a gift box labelled with the guest's name; tapping opens the card (remembered for the session, with a "wrap it again" button). First 6 photos in assorted rounded frames.
- **trailer** (Movie trailer): a dark movie teaser. The first album photo is a black and white background with a slow zoom between letterbox bars; the guest is billed as "special guest", with showtimes, stills from the film (first 5 photos, black and white) and end credits.
- **viewfinder** (Viewfinder): seen through a camera viewfinder: blinking REC, the countdown shown as a timecode, focus brackets on the portrait, ISO/aperture/shutter readout. The first 6 photos form a black and white contact sheet, with the 2nd circled in red.
- **neon** (Neon night): a night street of pink and cyan neon. A glowing "Graduated at last!" sign with one flickering letter, the guest's name in an OPEN-style box, a glowing photo frame.
- **2026-12-28 batch** (vintage / cinema / IT, all original): each card is the template's hero (below) followed by the shared Kit sections, styled per template. Photos shown: the portrait and the first 4 album photos (`TEMPLATE_NEEDS`: portrait, 4 photos). Admin themes in `app/themes.css`, guest button colours in `lib/guest-theme.ts`, heading fonts in `app/theme-fonts.ts`. Their 1200x630 preview images share one layout (`themed()` + the `more` table in `app/og/styles.tsx`) and their 9:16 posters share `app/og/poster/posters/themed.tsx` (looks in `posters/more.tsx`). The recap uses the default frame for them.
  - **telegram**: a yellowed telegram form (number, word count, sender, red URGENT stamp), the message typed on tapes ending in STOP, a clipped sepia portrait.
  - **album**: an old family album: gold-stamped leather cover, black pages, paper photo corners, white-pen captions, a glassine sheet over the details.
  - **vinyl**: the portrait as the album cover with the record sliding out and spinning; side A lists the details as tracks, side B the photos, the letter as liner notes.
  - **typewriter**: a typed letter on onion-skin paper with red-ribbon words and a crossed-out word fixed by hand, a carbon copy for the details, an ink signature.
  - **library**: a cloth-bound book with the portrait pasted in and a call number, a due-date slip stamped with the ceremony date, the catalogue card for the details.
  - **ticket**: a premiere poster, an admission ticket with a row and seat derived from the guest's number, a perforated stub, a marquee countdown, film-strip stills.
  - **clapper**: a clapperboard (production, roll, scene, take), a call sheet with the guest as "special guest", behind-the-scenes stills, director's notes.
  - **silent**: 1920s sepia picture with flicker and grain, art-deco frames, title cards between scenes, "The End".
  - **drivein**: a night sky over a big screen showing the portrait, parked cars, a light-bulb marquee with changeable letters, a car-radio countdown.
  - **storyboard**: a pencil storyboard sheet: numbered panels with camera notes (WIDE, CLOSE-UP...), the guest highlighted in the cast.
  - **ide**: a dark code editor: the event as a typed object, the guest passed to `celebrate()`, "build passing", a terminal countdown, `assets/` and `README.md`.
  - **pixel**: an original 8-bit game: "Level complete!", the portrait as the player sprite with HP/XP bars, a quest dialog for the guest, a quest log, inventory and a save point.
  - **blueprint**: white lines on blueprint blue, dimension lines and callouts around the portrait, a title block (issued to the guest), revision notes.
  - **retroos**: a desktop of an imaginary 90s system (not modelled on a real one): bevelled windows, an Invitation.txt dialog with "I'll be there" / greyed-out Cancel, a progress bar.
  - **circuit**: a green PCB with copper traces and blinking LEDs, the portrait in a chip socket, the guest silkscreened as a component, a pinout and a seven-segment countdown.
  - **waxseal**: a handwritten letter (Dancing Script) on cream paper with a gilded double rule, a red wax seal with the initials, the portrait as an arched miniature, wax-seal countdown.
  - **stamps**: a stamp album page; perforations come from a CSS mask (`content-box` + a radial hole pattern) on the stamp's padding only, so the photo itself stays whole. Postmark dated on the ceremony day.
  - **darkroom**: red safelight glow, the portrait fades in like a developing print (`filter` animation), prints hang from a drying line with pegs, LED timer countdown.
  - **award**: an imaginary graduation awards night with sweeping spotlights, an original star trophy drawn in CSS, the guest as guest of honour, album captions "Nominee ·".
  - **chat**: an original messaging design (not any real app); bubbles pop in one after another, the portrait is a photo message, details/countdown/album/letter are cards in the thread.
- Removed: **bao** (Newspaper) and **apphich** (Poster) at Thanh Duy's request (2026-12-12). Old links with `m=bao`/`m=apphich` fall back to the default template.
