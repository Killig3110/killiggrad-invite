# 3. Admin area and storage

## Roles
- **Main admin** (the owner): goes to `/admin`, logs in with `ADMIN_PASSWORD` (username empty or `admin`). Owns the invite at `/` and manages friend accounts at `/admin/users`.
- **Friends**: accounts the main admin creates (username + password). Each owns the invite at `/<username>` and has the same admin pages, limited to their own data. They can change their password at `/admin/account`.
- **Guests**: only open the card link. The card shows no way into admin.

## Owners and accounts (`lib/owner.ts`, `lib/accounts.ts`)
- Every stored row (`guests`, `rsvps`, `messages`, `opens`, `checkins`) has an `owner`: `main` or the friend's username. Rows from before accounts existed are `main`. Every admin function in `lib/store.ts` takes the logged-in owner and filters on it, including updates and deletes, so one account can never read or change another's guests, messages or photos.
- Invite content: `config/invite.json` (main) or `config/u/<username>/invite.json` (friend). A friend who hasn't saved anything gets `blankInvite` from `lib/invite.ts` (placeholders, no photos).
- Guest links: friends' links are signed with the owner included (`kg-guest-v2|<owner>|...`), so a link only works on the invite it was made for. The main admin's links are signed exactly as before, so links already sent keep working. `/og` and `/calendar.ics` take `?u=<username>` for a friend's invite.
- Accounts: Supabase table `accounts` (local dev: `.data/accounts.json`). Passwords are hashed with scrypt and a random salt. Usernames: 3 to 24 characters, `a-z 0-9 -`, not a reserved path (`admin`, `api`, `og`...), and can't be changed. A locked account can't log in and its invite returns 404. Deleting an account removes its guests (and through them replies, messages, opens, photo files) and its content file.
- Session cookie: `m.<time>.<sig>` for the main admin (the older `<time>.<sig>` still works), `u.<username>.<time>.<p|c>.<session id>.<sig>` for a friend, where the signature covers the device kind, the session id and a fingerprint of the stored password hash. A new password or locking the account signs that friend out everywhere.
- **Server-side sessions**: the main admin cookie is `m.<time>.<session id>.<sig>` and each request checks the id in `admin_sessions`; friends' ids are checked in `accounts.sessions`. Logging out deletes the id, so a copied cookie stops working at once. `/admin/users` shows how many devices the main admin is logged in on, with "Sign out other devices".
- **Wrong-password limit** (`lib/login-guard.ts`): stored in Supabase (`login_fails` + `login_fail()`), so it holds across Vercel instances: 5 misses per IP (hashed) or 20 per username in 15 minutes blocks logins for the rest of the window. In-memory fallback without Supabase.
- **One login per kind of device** (friends only, against lending accounts): `accounts.sessions` holds one session id for `phone` (tablets count as phones) and one for `computer`, picked from the user agent at login (`deviceKind()` in `lib/auth.ts`). A new login on the same kind replaces the id, so the older device is signed out on its next request. Logging out frees the slot. `/admin/users` shows each friend's phone and computer login (device, browser, since when) with a Sign out button. Without the `sessions` column (schema.sql not run again) logins are not limited. Someone could fake their user agent to get a third login; ordinary friends won't.
- **Renaming the graduate wipes old guests** (friends only, against lending accounts): saving the invite with a different `graduate.name` (accents, case and spaces ignored, `nameKey()` in `lib/owner.ts`) after the account has any guest asks first (the editor shows the guest count and requires typing the new name), then runs `deleteOwnerData` (guests, links, replies, wishes, chats, check-in photos, presence) before saving. With no guests yet the name can change freely. The main admin is exempt.

## Login (`lib/auth.ts`)
- A single password in the `ADMIN_PASSWORD` environment variable (at least 16 characters) and a session signing key `SESSION_SECRET` (random string, at least 32 characters). If either is missing, the login page shows setup instructions and nobody can log in.
- Correct login: sets the `kg_admin` cookie = `<created seconds>.<signature>`, where the signature is HMAC-SHA256 with `SESSION_SECRET` over the creation time and a fingerprint of the password. The cookie is httpOnly, secure (production), sameSite=lax. The server rejects tokens older than 7 days, even if the browser still holds the cookie.
- The password cannot be derived from the cookie (unlike the old version, where the cookie was an HMAC of the password itself, so a leaked cookie allowed guessing the password).
- Changing `ADMIN_PASSWORD` or `SESSION_SECRET` on Vercel + Redeploy invalidates every old session. The Log out button only clears the cookie in that browser; if a cookie may have leaked, change `SESSION_SECRET`.
- Comparison uses `timingSafeEqual` on hashes. A wrong password is delayed by 0.8 s. Each IP is blocked for the rest of a 15-minute window after 5 wrong attempts (in-memory counter per server instance, only an extra layer; the main defence is a long password).
- Security headers for every page are set in `next.config.ts`: `frame-ancestors 'self'` / `X-Frame-Options`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`.
- Access is checked at 3 layers: the layout `app/admin/(protected)/layout.tsx`, each server action (`requireAdmin()`), and the upload API (`isAdmin()`).
- `app/admin/layout.tsx` has `dynamic = "force-dynamic"` so admin pages are never built statically.

## Invite content (`lib/content.ts`)
- `getInvite()`: reads `config/invite.json` from Vercel Blob (`get(..., { useCache: false })` to always be fresh), then `normalize()` merges it with the defaults in `lib/invite.ts`. On error or when nothing is saved, the defaults are used. `React.cache` makes each request read it only once.
- `saveInvite()`: `normalize()` then `put()` overwrites the file (public, no random suffix).
- `normalize()` validates every field: trims lengths, strips control characters, the date must be `YYYY-MM-DDTHH:MM:SS+07:00`, duration 15 to 720 minutes, the template must be in the list (old ids are mapped), links must be http(s), photos may only be `/photos/...`, `/uploads/...` or `https://*.public.blob.vercel-storage.com` URLs. At most 16 album photos.
- Locally (no `BLOB_READ_WRITE_TOKEN`, not production): saves to `.data/invite.json` (gitignored).
- Production without Blob: the card runs with the default content, the Save button is disabled and the page explains how to enable Blob.

## Photos
- The browser shrinks photos to at most 2000px and exports JPEG 85% (stripping EXIF, including GPS) before uploading. Chrome cannot read HEIC: the user is told to convert to JPG.
- Production: uploads go straight from the browser to Blob with `upload()` from `@vercel/blob/client`. `app/admin/api/upload/route.ts` only issues the token (login required), limited to JPEG/PNG/WebP, 8 MB, path `photos/...` with a random suffix.
- Locally: the file is POSTed to the same route and saved to `public/uploads/` (gitignored).
- Removing a photo from the album does **not** delete the file on Blob (kept simple). Hobby includes 1 GB; a 2000px photo is about 300 to 600 KB, so there is plenty of room.

## Photo cleanup (`lib/photo-cleanup.ts`)
After each save of `/admin/content` or `/admin/day`, photos that left the invite are deleted from Blob, and so are uploads in the owner's folder that no invite uses and that are older than 3 days (a draft kept in the browser keeps its photos meanwhile). A photo any other invite still points to is never deleted.

## Export and new links (`app/admin/ExportDialogs.tsx`, `app/admin/export.ts`)
On Send invites, each guest's **Export** button offers, first, the **compact 9:16 card** (`/og/story`, 1080 × 1920, drawn on the server with next/og in the guest's template: guest name, graduate, date and time, venue and a QR code to the guest's own link; owner login required, never cached; layout and per-template themes in `app/og/story/styles.tsx`), meant for sending in a chat or posting as a story. Then the **whole card** (long; better as a keepsake) (their invite page as seen on a phone, 430px wide at up to 3x, envelope open: loaded with `?shot=1` in a hidden iframe, owner only, drawn by `app/ShotHelper.tsx` with modern-screenshot),  their printable QR card (site logo, QR with the logo in the middle, "To <guest>" and "From <graduate>") and their card image (the `/og` preview at `?scale=2`, 2400 × 1260), each as PNG, JPG or PDF. **Export all** does the same for every guest shown in the list: one PDF with a page per file, or a ZIP of PNG/JPG. All made in the browser (pdf-lib, fflate loaded on demand).
**New link** (same dialog) raises `guests.link_v`: the link already sent stops opening their card and a new one is shown; replies stay. Version 1 links are signed as before; later versions end in `.<v>`. The invite, `/og`, replies and check-in all check the version (`lib/guest-access.ts` `liveGuest`/`guestOf`). A deleted guest's link also stops opening their card. Needs `link_v`: run `supabase/schema.sql` again.

## Security headers (`next.config.ts`)
CSP without script-src (frame-ancestors, object-src, base-uri, form-action, upgrade-insecure-requests), X-Frame-Options, HSTS, COOP, nosniff, Referrer-Policy, Permissions-Policy.

## Spam limits (`lib/rate-limit.ts`)
Wishes, RSVP, chat and check-in photos have short-burst limits per guest link and per IP (for example 3 wishes a minute), on top of the totals in `lib/store.ts`. Over the limit the guest sees "sending too fast, wait a minute". Counters live in server memory, so they are one layer, not a guarantee.

## Admin language
The admin pages are bilingual too (strings in `lib/admin-dict.ts`). The EN / VI button in the admin menu sets the same `lang` cookie as the invite. The printed QR image uses the language of the guest's link, not the admin's.

## Content page (`/admin/content`)
One screen: the real card in a phone frame (`/admin-preview?edit=1`) on the left, the details on the right. On phones they are two tabs, "Card" and "Details".
- **Click on the card to edit.** In edit mode `Preview.tsx` tags every element showing a content field (name, nickname, degree, school, class, date, venue, address, city, invitation, letter, main photo, stamp, album photos) with `data-kg` and posts `kg-pick` when one is clicked; the editor opens that field's section, scrolls to it and puts the cursor in it. A click on a decoration lying over a photo (tape, frame) reaches the photo underneath (`elementsFromPoint`). Photos are matched by their slot (`data-kgslot`, written by `Pic`), not by file, so the same photo used twice still opens the right slot.
- **The other way round:** focusing a field outlines where it shows on the card and scrolls the card there.
- **Empty spots are visible:** in edit mode an empty photo becomes a dashed "+ Main photo" / "+ Photo 3" picture and an empty text shows as "‹Full name›", and the album is padded to the number of photos the style shows, so every spot can be clicked. The VI / EN switch shows the card in English; a click then opens the English field.
- **Required details** (`lib/requirements.ts`): every style needs name, nickname, self pronoun, degree, school, class, venue, address, invitation and letter; most need a main photo; Film roll also needs the stamp photo and the city; each style needs as many album photos as it shows (Film roll 5, Timetable 4, Mixtape and Trailer 5, the others 6). The starting texts of a friend account ("Tên của bạn"...) count as empty. A box at the top lists what is missing for the default style (tap an item to go there), each section shows "x missing" or "Done", and each field is marked.
- **Save** is refused while anything is missing, in the browser and again on the server (`save` in `app/admin/actions.ts`). Unsaved work is kept in the browser (`localStorage`, `kg.draft.<owner>`) until it is saved or discarded, so a half-filled invite isn't lost.
- **Styles:** the style list shows "✓ Ready" or "x missing" for each style. Only ready styles can be given to guests on the link page and used when rotating styles; if content changes later and a guest's style is no longer ready, that guest sees the default style.

Fields: default style, graduate, date and venue, invitation text (`{guest}`), letter, main photo (click the photo to pick the crop focal point `position`), stamp photo, album (captions, wide photos, reorder, replace, delete, add several), contact button, Zalo / Messenger / phone (buttons right on the guests' invite), default way to address guests, message sent with the link, and the English copy of the texts (`invite.en`; empty English fields fall back to Vietnamese).

## Link generator (`/admin`)
One person (honorific, name, template, invite language) or a whole list (one person per line, the honorific is detected, templates rotate or one is chosen, one language for the whole list). English links copy the English share message. Buttons to copy the link, copy the message, share, and a QR code per guest. Every guest is saved on the server and the link is signed there (see below); the "Guest list" section lists all guests from the server, newest first, with a delete button. If the browser still holds links from the old localStorage history (`killiggrad.links`), a notice offers to remake them as signed links in one click and then clears the old history. If `GUEST_LINK_SECRET` or Supabase is not set up in production, the page says which one is missing. There is a redesign mockup (not built yet): https://claude.ai/artifact/C6jibXJk59izBPBQGxSNmf.

## Guest list (Supabase)
- Tables (all in `supabase/schema.sql`): `guests`, `rsvps`, `messages`, `opens`, `checkins`, plus the private storage bucket `checkins`. The others reference `guests` with `on delete cascade`, so deleting a guest also deletes their answer, messages, opens and check-in rows; the server removes their photo files from the bucket first. Opens are recorded through the `record_open` function in one statement.
- Table `guests` (`supabase/schema.sql`): `id` (8 characters, also inside the signed link), `prefix`, `name`, `template`, `lang`, `created_at`. Row level security is on with no policies, so the public anon key can read nothing; only the server, with `SUPABASE_SECRET_KEY`, can.
- `lib/store.ts` calls the Supabase REST API (PostgREST) with `fetch`, no extra library. New `sb_secret_...` keys go only in the `apikey` header; legacy `service_role` JWT keys are also sent as `Authorization: Bearer`. The key never goes to the browser (no `NEXT_PUBLIC_` name, `server-only` import).
- At most 200 guests per creation and 2,000 listed. Names are cleaned the same way as in links.
- Locally, without Supabase, guests are saved to `.data/guests.json` (gitignored). In production without Supabase, creating links shows a setup message instead.
- Supabase pauses free projects after 7 days without any request. If that happens, open the project in the Supabase dashboard and click Restore; nothing is lost.

## Guestbook (`/admin/guestbook`)
Wishes show on the invite as soon as a guest sends them. This page lists the ones shown, then the hidden ones. Hide takes a wish off the invite, Show again puts it back, Delete removes it for good (after a confirmation).

### Notifications
The admin menu shows what is new since the owner last opened each page: new RSVPs on Stats, wishes on Guestbook, check-ins on Check-in photos, unread messages on Messages (`adminActivity()` in `app/admin/activity-actions.ts`, polled every 30 s; "last opened" is kept in the browser). The total also shows in the tab title. The bell button turns on browser notifications on that device while an admin tab is open (no push service; nothing arrives when every admin tab is closed). Guests get a note and an unread dot when the owner writes to them.

## Stats (`/admin/stats`)
Totals (guests, opened, coming, not coming, total people = guests coming plus the people they bring), then one row per guest: opens (count, first and last time), their reply, and how many guestbook messages and check-in photos they sent. Guests who replied come first, then those who opened, each newest first. Opens come from the `opens` table; the admin's own visits while logged in are never counted. Times are shown in Vietnam time.

## Check-in photos (`/admin/checkins`)
Photos guests sent, newest first, with the guest's name and time. Images load through `/admin/api/checkin/<id>`, which requires login and redirects to a Supabase link that expires after 60 seconds, so the bucket stays private. Delete removes the file and the row. The page shows the window in which guests can send photos; the admin can test any time by opening a guest's link while logged in.

## Ceremony day (`/admin/day`, `/admin/chat`)
- **Remind guests**: two message templates (the day before, the morning of) with `{guest}` and `{link}`; copy one guest's message or all of them, for guests who said they are coming or everyone except those who said no.
- **Meeting spots**: a short welcome line, an optional map image (a screenshot of Google Maps or a campus plan), up to 12 spots with name, note and Google Maps link. Pick "Pin on image" and click the map to place a spot. Saved inside the invite content (`day`), edited only here.
- **Who is where**: the host sets their own spot; guests set theirs from the invite. Table `presence (owner, who, spot, updated_at)`; entries older than 12 hours are ignored. Refreshed every 15 seconds.
- **Photo wall**: guests tick "share on the photo wall" when sending a check-in photo (columns `caption`, `shared`, `approved` on `checkins`). Nothing appears until the host approves it at `/admin/checkins`. Wall photos load through `/api/photo/<id>` with the guest's signed link.
- **Chat**: table `chats (guest_id, owner, from_owner, body, seen)`, max 500 characters per message and 300 per guest. Guests poll every 5 seconds; the inbox shows unread counts.

## Send invites page (`/admin`)
Layout follows the mockup in `ux/link-generator`: three tabs on the left, a live preview on the right (below on phones, with a fixed Copy bar).
- **One guest**: title chips (or type another), big name field, template and language, message tone (Casual / Polite, picked from the title; polite for thầy, cô, chú, bác, ông, bà...), editable message with `{guest}`, `{call}`, `{link}`. **Copy invitation** makes the signed link the first time (reusing the stored guest if the same name, template and language already exist) and copies message + link. The toast offers **Mark as sent**.
- **Many**: paste one name per line; lines are parsed as you type, titles can be changed per line, duplicates (in the paste or already in the list) are skipped.
- **Guests**: progress bar of sent / all, search, filter all / not sent / sent, tap the circle to mark sent, copy, QR, delete. Sent marks live in this browser only (localStorage `killiggrad.sent`).
- The preview shows the chosen template's real opening screen with the guest's name (tap it to open, Replay to see it again; a sample name until one is typed) and the chat bubble with the message and the real `/og` image (generic until the link exists).

## Deleting a friend account
`/admin/users` > Delete does not remove the account at once. It sets `accounts.delete_at` to now + 3 days: from that moment the friend cannot log in (their session is rejected), their invite answers 404, and the row shows the time left with a **Restore** button that clears `delete_at` and brings everything back. When the countdown ends, `lib/purge.ts` removes everything that belonged to the account: guests, replies, wishes, opens, check-ins and their private photos (`deleteOwnerData`), the photos on Blob under `photos/u/<username>/` plus any other Blob photo their invite referenced that the main invite does not use, the invite file `config/u/<username>/invite.json`, and the account row. The purge runs when the main admin opens `/admin/users` and once a day from Vercel Cron (`/api/cron/purge`, protected by `CRON_SECRET`). Needs the `delete_at` column: run `supabase/schema.sql` again after updating. Friends upload only under their own `photos/u/<username>/` prefix (checked by the upload route).

## Home page look
The public home page (`app/Landing.tsx`) has its own default look (ivory paper, navy, diploma gold, serif headings) and a picker in the top bar that switches to any template's theme (`app/themes.css`, shared with the admin; fonts in `app/theme-fonts.ts`). The choice is the `kg_site_theme` cookie (`lib/site-theme.ts`); the big sample follows it, and the login page uses it too while the admin look is set to follow the template.

## Admin look (themes)
- The admin follows the logged-in person's invite: its default template picks a matching theme (`lib/admin-theme.ts`, `app/admin/themes.css`). Each theme only swaps the design tokens of `generator.module.css` (`--bg`, `--panel`, `--ink`, `--accent`...), a heading font and a light background motif, so every admin page follows without page-specific CSS.
- The sidebar has a picker: "match the invite" (default), "default" (the neutral look) or any one theme. The choice is the `kg_admin_theme` cookie on that browser (path `/admin`). The login page always uses the default look.
- Theme fonts are loaded with `preload: false`, so only the active theme's font file is downloaded.

## Setup check (`/admin/setup`, main admin only)
Lists every Vercel variable from 04 as set / not set / not right (lengths and formats only, never values) and probes each Supabase table with a column from the latest `supabase/schema.sql`, so a schema that needs to be run again shows up with the fix to apply.

## Own HTML design (`/admin/design`)
Any account (main admin or friend) can upload an invitation `.html` made elsewhere; it replaces the built-in template for **that account's** invite only, while the guest layer (reply, guestbook, chat, language) stays on top.
- **Import** (`app/admin/(protected)/design/DesignAdmin.tsx`, API `app/admin/api/custom/route.ts`, a route because files up to 4 MB exceed the 1 MB server action limit): the server cleans the file (`lib/custom-html.ts`) and reports what it removed and which images won't load (other websites, files next to the HTML); each can be replaced with an upload (same Blob folder as photos; `lib/photo-cleanup.ts` keeps images any design uses).
- **Fields**: texts from Invite content found in the file (names, date in several formats, time, venue, address) can be turned into `{{fields}}`; any other text (e.g. the sample guest "bạn") can be replaced occurrence by occurrence. Fields: `lib/custom-fill.ts` (`{{khach}}`, `{{Khach}}`, `{{ten_khach}}`, `{{xung_ho}}`, `{{ten}}`, `{{ten_goi}}`, `{{truong}}`, `{{nganh}}`, `{{ngay}}`, `{{thu}}`, `{{gio}}`, `{{dia_diem}}`, `{{dia_chi}}`, `{{ban_do}}`, `{{qr}}`). Values are HTML-escaped; `{{qr}}` becomes an `<img>` (only in text, never inside an attribute).
- **Storage**: Supabase `custom_designs` (one row per owner: saved `html`, `enabled`, `scripts`, `name`, and the `draft` being edited). Not on public Blob, so the design can't be opened without a guest link. Deleted with the account (`lib/purge.ts`).
- **Showing it**: when `enabled`, `app/invite-page.tsx` renders `app/CustomFrame.tsx`, a full-screen `<iframe sandbox>` of `/frame?u=<owner>&to=<token>` (`app/frame/route.ts`). `/frame` has the same access rule as the invite (live signed guest link, or the owner logged in; otherwise 404), cleans the HTML again, fills the fields for that guest and adds the open-tracking note. The owner can still try built-in templates with `?m=`. The preview on `/admin/design` loads `/frame?draft=1` (owner only, sample guest "anh Tuấn"), so it runs under exactly the guests' rules. `/og` images and exports still use the built-in template.
- **Security layers**: (1) allowlist sanitizer (sanitize-html + CSS cleaning: no `<script>` in safe mode, no `on*=`, forms, iframes, objects, `<base>`, `<meta refresh>`, `javascript:` URLs, external `@import` except Google Fonts); (2) `/frame` sends its own CSP (`default-src 'none'`, images only `data:`/`blob:`/our Blob, fonts only Google, no connect, `form-action 'none'`, and the CSP `sandbox` directive so even a direct visit gets an opaque origin) and is excluded from the site-wide CSP in `next.config.ts`; (3) the iframe never has `allow-same-origin`, so the design can't read the site's cookies, storage or the page around it.
- **JavaScript**: safe mode (default, and the only mode for friends) removes all JS and adds a CSS fix (`noJsFix`) that applies "state" rules like `.reveal.visible` / `.cover.hide` up front so content hidden until a script runs still shows. The main admin can tick "keep the file's JavaScript": inline scripts and handlers stay and run with `allow-scripts` inside the same sandbox (opaque origin, no network, no modals, no top navigation). The script author is the invite's owner, so what it can see (the invite, this guest's name and link) is theirs already. To let a friend keep JS, `scriptsAllowed()` in `lib/custom-store.ts` is the single switch.
