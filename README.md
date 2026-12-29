<p align="center"><img src="app/icon.png" width="84" alt="KilligGrad wax seal logo"></p>

<h1 align="center">KilligGrad</h1>

<p align="center"><b>Online graduation invitations where every guest gets their own link, and the card greets them by name.</b></p>

<p align="center">
  <a href="https://killiggrad-invite.vercel.app"><b>Live site</b></a> ·
  <a href="https://killiggrad-invite.vercel.app/demo/film?name=Lan%20Anh"><b>Open a sample card</b></a> ·
  <a href="docs/README.md">Docs</a>
</p>

<p align="center">
  <img alt="Next.js 16" src="https://img.shields.io/badge/Next.js-16-000?logo=nextdotjs">
  <img alt="React 19" src="https://img.shields.io/badge/React-19-149eca?logo=react">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-strict-3178c6?logo=typescript&logoColor=white">
  <img alt="Supabase" src="https://img.shields.io/badge/Supabase-Postgres%20%2B%20Realtime-3ecf8e?logo=supabase&logoColor=white">
  <img alt="Vercel" src="https://img.shields.io/badge/Vercel-Hobby%20(free)-000?logo=vercel">
</p>

![KilligGrad home page](docs/media/home.jpg)

## Try it
Open the [live site](https://killiggrad-invite.vercel.app), type your name under **"Thử với tên của bạn" / "Try it with your name"**, and the sample card opens addressed to you. The samples use a made-up graduate and drawn pictures, and the public demo writes nothing to the database (no RSVP, wishes or chat), so anyone can play with it.

Real invitations are only reachable through a signed personal link; strangers who open the site without one see the home page and the samples, never anyone's real card.

| Guest on a phone | Owner in the admin |
|---|---|
| <img src="docs/media/demo-guest.gif" width="300" alt="A guest types their name, opens the envelope and scrolls through the card"> | <img src="docs/media/demo-admin.gif" width="520" alt="The owner edits the name by clicking on the card, makes a personal link and opens the QR export"> |
| Type a name, open the envelope, scroll the card. | Click the card to edit it live, make a link for "chị Lan", export her QR card and link preview. |

## Why I built it
Vietnamese graduation invitations are personal: you address each guest with the right honorific ("anh", "chị", "bạn"...) and your own way of speaking. Printed cards and generic e-cards can't do that at scale. KilligGrad lets a graduate write the card once and send everyone a link that opens *their* card, with their name on the envelope, in the message, in the page title and even in the chat preview image when the link is pasted into Zalo or Messenger.

It runs entirely on free tiers (Vercel Hobby, Supabase free, Vercel Blob), so it costs nothing to host.

## Features
**For guests**
- A personal card that names them on the envelope, in the message and in the link preview (1200×630 image per guest and style).
- 31 visual styles (vintage, cinema, tech and more), each with its own opening animation; Vietnamese or English.
- Countdown, photo album, a letter from the graduate, add-to-calendar (Google, iPhone, Outlook `.ics`), directions.
- **Reply** sheet: RSVP with party size, wishes that float over the card like live-stream comments, private chat with the graduate.
- **Open links** for posting to Facebook or a group chat: everyone who replies types their name and party size and becomes their own row in the guest list and headcount.
- **Ceremony day** mode: photo check-in, meeting spots on a map with "I'm here / on my way", a shared photo wall.
- **Recap** after the ceremony: the card becomes a keepsake page (ceremony photos, wishes, numbers) with a 9:16 video made in the browser, cut to the beat like a CapCut / Reels edit, with music composed on the fly in WebAudio (three moods, or the guest's own track).

**For the graduate (admin)**
- **Edit on the card**: click any text or photo on a live preview to edit it; a checklist shows what each style still needs.
- Make links one by one or in bulk, with a ready-to-paste message; track who was sent, who opened, who is coming.
- **Export** per guest: printable QR card with logo and names, link preview image, or the whole card as PNG / JPG / PDF; bulk PDF / ZIP.
- Change a guest's template from the guest list, for everyone at once or at random (links already sent follow it), or revoke a single guest's link without touching the others.
- Live updates (Supabase Realtime) and Web Push notifications for new replies, including on iPhone from the Home Screen.
- Friend accounts: other graduates get their own invite at `/<username>` with fully separated data.

![Four of the styles](docs/media/styles.jpg)

| Edit on the card | Per-guest export |
|---|---|
| ![Content editor](docs/media/admin-editor.jpg) | ![QR and preview export](docs/media/admin-export.jpg) |

## Tech stack
| Layer | Choice | Why |
|---|---|---|
| Framework | Next.js 16 App Router, React 19, TypeScript | Server components render each guest's card on the server; server actions replace a hand-written API |
| Styling | CSS Modules, `next/font` | 31 very different looks with no shared CSS bleeding between them |
| Content and photos | Vercel Blob | The invite is one JSON document; photos are resized and stripped of GPS in the browser before upload |
| Guests, replies, chat | Supabase Postgres (RLS on, no public policies) | Only the server's secret key can read or write |
| Live updates | Supabase Realtime broadcast | Tiny "something changed" pings on hashed channel names; data still goes through server actions |
| Notifications | Web Push (VAPID) + service worker scoped to `/admin` | Free, no third-party push service |
| Images | `next/og` (satori) | Per-guest, per-style link preview images |
| Export | `qrcode`, `modern-screenshot`, `pdf-lib`, `fflate` | QR cards, full-card screenshots, PDF and ZIP built in the browser |
| Recap video | Canvas + `MediaRecorder`, WebAudio (`OfflineAudioContext`) | 1080×1920 video with beat-synced music made on the device; no server rendering, no music licences |
| Hosting | Vercel Hobby | Free; every PR gets a preview deployment that must pass before merge |

## Architecture
```mermaid
flowchart LR
  G["Guest's phone<br/>/?to=signed-token"] -->|"HTTPS"| N
  O["Graduate<br/>/admin"] -->|"session cookie"| N
  V["Visitor without a link"] -->|"/ and /demo/*"| N

  subgraph Vercel["Vercel (Hobby)"]
    N["Next.js 16<br/>server components + server actions"]
    P["proxy.ts<br/>nonce CSP for /admin"]
    OG["/og<br/>per-guest preview image"]
    CR["Cron<br/>purge deleted accounts"]
  end

  N --> B[("Vercel Blob<br/>invite JSON + photos")]
  N --> S[("Supabase Postgres<br/>guests, RSVPs, wishes, chat, check-ins")]
  N --> ST[("Supabase Storage<br/>private check-in photos")]
  N -- "broadcast ping" --> RT["Supabase Realtime"]
  RT -. "something changed" .-> G
  RT -. "something changed" .-> O
  N -- "Web Push" --> O
```

How a guest's card is rendered:
1. The guest opens `/?to=<payload>.<signature>`. The server verifies the HMAC signature; a missing or tampered token never shows anyone's card.
2. The invite content is read from Blob and turned into one display model (`buildView`) in the guest's language, with their name, the date in Vietnam time and calendar links filled in.
3. The style chosen for that guest renders the model. Every style is a separate component taking the same `InviteView`, so adding a style never touches the data layer.
4. Anything the guest sends (RSVP, wish, chat, photo) goes through a server action that re-checks the signed link and rate limits, writes to Supabase, then pings Realtime and Web Push after the response.

More detail: [docs/02-architecture.md](docs/02-architecture.md).

## Security
Built as a real product for real guests, so the boring parts are done properly:
- **Signed guest links**: HMAC-SHA256 with a server secret, compared in constant time. Names can't be edited in the URL, and a single guest's link can be revoked (versioned per guest).
- **No public data access**: Supabase RLS is on with no policies; the browser never holds a database key that can read data. Realtime pings carry no names or text, on channel names derived from a secret salt.
- **Admin login**: password of at least 16 characters; a signed 7-day cookie backed by a server-side session row checked on every request, so logout and password changes end sessions at once; brute-force limit shared across server instances (5 misses per IP and 20 per username per 15 minutes, IPs stored only as keyed hashes).
- **Headers**: nonce-based script CSP on the admin pages, CSP on the rest, HSTS, COOP, `noindex` on admin and demo pages.
- **Abuse limits**: burst limits per guest link and per IP on every write and on polling; per-guest caps on wishes, photos and chat; uploads checked by type, magic bytes and size; preview image sizes above 1× limited to the admin.
- **Privacy**: photos are downscaled and EXIF/GPS-stripped in the browser; check-in photos are private by default and served to the admin through 60-second signed links; guests are told that opens are tracked.
- **Public demo**: made-up content only; the visitor's typed name is limited to letters, 24 characters, never stored.
- No secrets in the repository: everything comes from environment variables (see below).

## The product in detail
### The 31 styles
| id | Name | Look |
|---|---|---|
| `film` | Film roll (default) | Kraft envelope, rolling film strip, polaroids, ticket |
| `diary` | Diary | Ruled paper, cut-out photos, stickers, sticky notes |
| `mixtape` | Mixtape | 90s cassette, tracklist, VHS frame |
| `terminal` | Terminal | Command line window, four years of git log |
| `boarding` | Boarding pass | Boarding pass with the guest's name, flight board, postcard |
| `schoolyard` | Schoolyard | Flame tree season, blue sky, yearbook |
| `timetable` | Timetable | Notebook label, weekly timetable, report card |
| `cute` | Cute | Pastel candy colours, chick in a cap, a gift box to open |
| `trailer` | Movie trailer | Black and white teaser, showtimes, end credits |
| `viewfinder` | Viewfinder | Camera viewfinder, REC, contact sheet |
| `neon` | Neon night | Pink and cyan neon signs, city night |
| `telegram` | Telegram | Yellowed telegram form, typed STOP tapes, red URGENT stamp |
| `album` | Photo album | Gold-stamped leather cover, black pages, photo corners, white-pen captions |
| `vinyl` | Vinyl | Album sleeve with a spinning record, sides A and B, liner notes |
| `typewriter` | Typewriter | Typed letter on onion-skin paper, red ribbon, carbon copy, ink signature |
| `library` | Library card | Cloth book cover, due-date slip, catalogue card, dedication page |
| `ticket` | Cinema ticket | Premiere poster, admission ticket with a row and seat per guest, tear-off stub |
| `clapper` | Film set | Clapperboard, call sheet with the guest as guest star, behind-the-scenes stills |
| `silent` | Silent film | 1920s sepia, art-deco frames, title cards, film grain, countdown leader |
| `drivein` | Drive-in | Open-air cinema at night, light-bulb marquee, big screen, radio dial countdown |
| `storyboard` | Storyboard | Pencil storyboard sheet, numbered panels, camera notes |
| `ide` | Code editor | The invite as a syntax-highlighted source file, build passing, terminal countdown |
| `pixel` | 8-bit game | Level complete screen, HP/XP bars, quest dialog and quest log, inventory |
| `blueprint` | Blueprint | Engineering sheet, dimension lines, callouts, title block |
| `retroos` | Retro computer | Imaginary 90s desktop, bevelled windows, an OK/Cancel dialog, boot screen |
| `circuit` | Circuit board | Green PCB, copper traces, portrait in a chip socket, seven-segment countdown |
| `waxseal` | Wax seal letter | Handwritten letter on cream paper with gilded edges, red wax seal with the initials |
| `stamps` | Stamp album | Photos as perforated stamps with values, a postmark dated on the ceremony day |
| `darkroom` | Darkroom | Red safelight, the portrait developing in a tray, prints on a drying line |
| `award` | Award night | Red carpet, sweeping spotlights, "and the graduate is…", a gold star trophy |
| `chat` | Chat | The invite as a message thread: bubbles, typing dots, photo messages, quick-reply buttons |

The default style is set in the admin (`/admin/content`). A link can carry its own style, used only if the invite has everything that style shows. The logged-in owner can try any style with `?m=<id>`.

### Admin pages
| Path | What it does |
|---|---|
| `/admin/login` | Login: the main admin leaves the username empty (or types `admin`) and uses `ADMIN_PASSWORD`; friends use the username and password made for them. 5 wrong tries in 15 minutes blocks the IP |
| `/admin` | Link generator, QR codes, guest list (saved on the server, with delete) |
| `/admin/stats` | Who opened the invite (first and last time, how often), who is coming and with how many people, guestbook and photo counts, totals |
| `/admin/guestbook` | Approve, hide or delete guestbook messages |
| `/admin/checkins` | Check-in photos guests sent on the day (private by default; approve the ones guests chose to share for the photo wall) |
| `/admin/day` | Ceremony day: reminder messages with each guest's link, meeting spots and a map with pins, who is where right now |
| `/admin/chat` | Private chat with each guest (unread count in the menu) |
| `/admin/content` | The card and its details side by side: click a spot on the card to edit it, see what is still missing for each style, save only when complete |
| `/admin/users` | Main admin only: create friend accounts (username + password), reset passwords, lock, delete (3-day countdown with a Restore button, then every row, photo and the invite file of that account is removed) |
| `/admin/account` | Friends: see their invite address and change their password |

**Friend accounts.** Each friend has their own invite at `/<username>` with its own content, guests, links, replies, guestbook and check-in photos, and only sees their own data in the admin. The main admin's invite stays at `/` and links already sent keep working. Needs Supabase, and `supabase/schema.sql` run again after updating.

**Ceremony day.** From 00:00 on the event date (Vietnam time) for two days, a guest's invite shows a banner and a "Today" sheet: check-in photo with a caption and an opt-in to the shared photo wall, meeting spots on the map with "I'm here" / "On my way" / "Left", where the host is, the approved photo wall, and private chat with the host. Chat is available from the moment the link is sent, in the Reply sheet. Updates are fetched every few seconds (no realtime service needed).

Content is saved to `config/invite.json` on Vercel Blob (a friend's to `config/u/<username>/invite.json`). Until something is saved, the defaults in `lib/invite.ts` are used. Photos are resized to 2000px and stripped of location data in the browser before upload. Sessions last 7 days and are signed with `SESSION_SECRET`.

### Guest link format
```
https://killiggrad-invite.vercel.app/?to=<token>
```
The token is `<payload>.<signature>`. The payload is base64url of the UTF-8 string `title|name|style|lang|id`, so Vietnamese names keep their accents; style and language are optional, and `id` is the guest's id in the guest list. The signature is an HMAC with `GUEST_LINK_SECRET`, so nobody can change the name in a link: a missing or wrong signature shows a generic greeting.

| Payload text | Opens |
|---|---|
| `anh\|Tuấn\|\|\|7ab8fwTK` | Default style, Vietnamese |
| `chị\|Lan\|cute\|\|fC7Gu3Z5` | Cute style, Vietnamese |
| `\|Minh Thư\|\|en\|Q2wErT6y` | Default style, English |

Links are only made in `/admin`, which saves each guest to the guest list first. Hand-typed links (`/?title=anh&name=Tuấn&m=schoolyard`) only work when running locally.

Old paths and ids keep working: the former Vietnamese paths (`/tao-link`, `/admin/dang-nhap`, `/admin/thong-tin`, `/lich.ics`), query names (`?xh=`, `?ten=`, `?mau=`) and style ids (`nhatky`, `chuyenbay`, `santruong`, `tkb`, `dethuong`) redirect or map to the current ones.

Links made before signing was added now show the generic greeting; the generator offers to remake the ones it remembers. Deleting a guest does not invalidate a link already sent; changing `GUEST_LINK_SECRET` invalidates all of them.

## Project structure
```
app/
  page.tsx              The invitation: reads the guest, picks style and language, renders it
  LanguageSwitcher.tsx  EN / VI button
  GuestLayer.tsx        Guest button row, hint arrow, rising wishes, chat note, open tracking (lib/guest-theme.ts colours)
  ReplySheet.tsx        Reply sheet: RSVP, wishes, chat, meeting spots (signed links only)
  DayHub.tsx            Ceremony day sheet: check-in, meeting spots, photo wall, chat
  og/route.tsx          Preview image with the guest's name
  calendar.ics/         Calendar file for iPhone and Outlook
  admin/                Login, link generator, guest list actions, content editor, upload API
lib/
  invite.ts             Default content and the Invite type
  content.ts            Read, save and validate content (Vercel Blob, or a local file)
  view.ts               buildView(): the display data every style uses, already translated
  i18n.ts               Languages and shared strings
  guest.ts              Guest token encoding and decoding
  guest-link.ts         Signing and verifying guest links (server only)
  store.ts              Guests, RSVPs, guestbook and opens on Supabase, or local files (server only)
  calendar.ts           Google Calendar link and .ics file
  auth.ts               Admin password and session
  templates-meta.ts     Style list (names, descriptions, colours) and old id mapping
templates/
  <id>/                 One folder per style: component, CSS Module, text.ts
  shared/               Pic, AddToCalendar and icons used by every style
public/photos/          Default photos
assets/                 Fonts for the preview image
scripts/                Python scripts that draw the site icon
supabase/schema.sql     Tables to create once in Supabase
docs/                   Project docs
```

## Running locally
Requires Node.js 20.9 or newer.
```bash
npm install
ADMIN_PASSWORD=local-test-password-123 \
SESSION_SECRET=$(openssl rand -base64 32) \
npm run dev
```
Open http://localhost:3000 for the invitation and http://localhost:3000/admin for the admin. Without Vercel Blob, content is saved to `.data/invite.json` and photos to `public/uploads/`; without Supabase, guests go to `.data/guests.json` (all gitignored). Without `GUEST_LINK_SECRET`, links are signed with a throwaway development key.

Before pushing, check types and the production build:
```bash
npx tsc --noEmit
npx next build
```

## Deploying to Vercel
1. On https://vercel.com/new, sign in with GitHub, pick this repo and deploy (no configuration needed).
2. In Settings > Environment Variables, add `ADMIN_PASSWORD` and `SESSION_SECRET` (see below).
3. In Storage, create a **Blob** store (Public) and connect it to the project.
4. Create a free Supabase project, run `supabase/schema.sql` in its SQL Editor, and add the three guest-link variables below (step by step in [docs/04-deploy-and-operations.md](docs/04-deploy-and-operations.md)). Then redeploy.
5. Open `/admin` on your site to log in, make links and edit the content.

`main` is protected: changes go through a pull request, and the Vercel preview check has to pass before merging.

## Environment variables
| Name | Required | Purpose |
|---|---|---|
| `ADMIN_PASSWORD` | Yes | Admin password, at least 16 characters |
| `SESSION_SECRET` | Yes | Random string of at least 32 characters (`openssl rand -base64 32`) used to sign sessions |
| `GUEST_LINK_SECRET` | Yes | Random string of at least 32 characters, different from `SESSION_SECRET`, used to sign guest links. Changing it invalidates every link |
| `SUPABASE_URL` | Yes | Supabase project URL, `https://<ref>.supabase.co` |
| `SUPABASE_SECRET_KEY` | Yes | Supabase secret key (`sb_secret_...`). Server only: never give it a `NEXT_PUBLIC_` name |
| `BLOB_READ_WRITE_TOKEN` | Set by Vercel | Added automatically when a Blob store is connected |
| `NEXT_PUBLIC_SITE_URL` | No | Your custom domain, so preview images use it |

## Contributing
- Write code, comments, docs, commit messages and PR titles and descriptions in English.
- Never hard-code text guests or the admin see: add it to both `vi` and `en` in `lib/i18n.ts`, `lib/admin-dict.ts` or the style's `text.ts`.
- New style: create `templates/<id>/` with a component taking `{ view: InviteView }` and a `text.ts`, then register it in `templates/index.ts` and `lib/templates-meta.ts` (with `labelEn` and `descEn`). Use `AddToCalendar` and `Pic` from `templates/shared/`.
- Vercel Hobby allows 100 deploys a day, and every push to a PR branch makes a preview deploy. Check locally first, batch commits, and push as rarely as possible.
