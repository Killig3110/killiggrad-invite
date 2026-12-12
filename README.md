# KilligGrad: graduation invitation

A personal graduation invitation site. Each guest gets their own link, and the invitation greets them by name, in Vietnamese or English, in one of 11 visual styles. The owner manages everything from a password-protected admin area: making links, printing QR codes, and editing the text and photos.

- **Live site:** https://killiggrad-invite.vercel.app
- **Stack:** Next.js 16 (App Router), React 19, TypeScript, CSS Modules, Vercel Blob (content and photos), Supabase free tier (guest list).
- **Hosting:** Vercel Hobby (free plan).
- **Full docs:** [docs/](docs/README.md) covers background, architecture, admin, deploy and open work.

## Contents
- [Features](#features)
- [Styles](#styles)
- [Languages](#languages)
- [Guest links](#guest-links)
- [Admin area](#admin-area)
- [Project structure](#project-structure)
- [Running locally](#running-locally)
- [Deploying to Vercel](#deploying-to-vercel)
- [Environment variables](#environment-variables)
- [Contributing](#contributing)

## Features
**For guests**
- A personal invitation that names the guest (for example "anh Tuấn") on the envelope, in the message and in the page title.
- 11 styles. The owner picks the style for each guest (or rotates them); guests can't change it.
- Vietnamese or English, switched with the **EN / VI** button and remembered in the browser. English is optional: the owner turns it on in `/admin/content`; without it the invite is Vietnamese only and the button is hidden.
- Countdown to the ceremony, photo album, a letter from the graduate.
- **Save the date** picker: Google Calendar, iPhone/iPad Calendar or Outlook (an `.ics` file with a reminder the day before).
- **Directions** to the venue on Google Maps and an optional Zalo/Messenger contact button.
- A 1200×630 preview image with the guest's name when the link is pasted into Zalo, Messenger or Facebook.
- A button row over the invite, in the template's colours: **RSVP / Reply** (attendance, wishes, private chat), **Today** on the ceremony day, and the owner's Zalo / Messenger / phone right there. A hint bubble with a bouncing arrow points at the button the guest hasn't used yet.
- Wishes show at once (no approval) and rise over the card like live-stream comments, for guests and for the owner viewing their own invite. The owner can hide or delete them. A note and an unread dot tell the guest when the owner wrote to them. The invite notes when a guest opens their link, and says so on the page.
- On the ceremony day **Today** opens check-in (photos only the owner sees, or shared on the photo wall), meeting spots and chat.

**For visitors without a link**
- `/` (and `/<username>`) without a guest link shows a home page instead of anyone's invite: what the site does, all 11 styles as live samples with made-up content (`/demo/<style>`), and a **Request an account** button that opens an email to the site owner (`ACCOUNT_REQUEST_EMAIL`). The owner, logged in, still sees their own invite there.

**For the owner (`/admin`)**
- A clean, flat admin (no gradients) with a sidebar: Invite, Guest replies, Ceremony day, Account; a top bar with a menu on phones. Counts of new replies show next to each page.
- Make a link for one guest, or for a whole list at once (one name per line; styles can rotate among the ones that have every photo and text they need).
- Choose the style and language of each guest's link.
- Copy the link, copy it with a ready-made message, share it, or download a printable QR code.
- Edit every text and photo at `/admin/content` by clicking on the card itself, in Vietnamese and English. Missing details are listed and must be filled before saving. Changes apply to links already sent.

## Styles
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

The default style is set in the admin (`/admin/content`). A link can carry its own style, used only if the invite has everything that style shows. The logged-in owner can try any style with `?m=<id>`.

## Languages
- Everything guests see exists in Vietnamese and English. Vietnamese is the default.
- The language is picked in this order: `?lang=` in the URL, then the `lang` cookie set by the EN / VI button, then the language stored in the guest's link, then Vietnamese.
- Fixed strings live in `lib/i18n.ts` (shared) and `templates/<id>/text.ts` (per style), always as `{ vi, en }`.
- Texts the owner edits have an English copy (`invite.en`, plus `captionEn` per photo). An empty English field falls back to Vietnamese.
- In English the guest is named without the Vietnamese title ("anh Tuấn" becomes "Tuấn").
- The admin pages are bilingual too, with their own EN / VI button.

## Guest links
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

## Admin area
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
