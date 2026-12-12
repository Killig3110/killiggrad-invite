# 3. Admin area and storage

## Roles
- **Owner** (Thanh Duy): logs in at `/admin` with an empty username and `ADMIN_PASSWORD`. Their invite is the home page (`/`, owner id `main`). Also manages friends' accounts at `/admin/users`.
- **Friends** (accounts): log in with the username and password the owner made. They get the same admin pages for their own invite at `/<username>`: their own content, guests, guestbook, stats and check-ins. They never see the owner's or each other's data. They can change their password at `/admin/account`.
- **Guests**: only open the card link. The card shows no way into admin.

## Login (`lib/auth.ts`)
- A single password in the `ADMIN_PASSWORD` environment variable (at least 16 characters) and a session signing key `SESSION_SECRET` (random string, at least 32 characters). If either is missing, the login page shows setup instructions and nobody can log in.
- Correct login: sets the `kg_admin` cookie = `<created seconds>.<signature>`, where the signature is HMAC-SHA256 with `SESSION_SECRET` over the creation time and a fingerprint of the password. The cookie is httpOnly, secure (production), sameSite=lax. The server rejects tokens older than 7 days, even if the browser still holds the cookie.
- The password cannot be derived from the cookie (unlike the old version, where the cookie was an HMAC of the password itself, so a leaked cookie allowed guessing the password).
- Changing `ADMIN_PASSWORD` or `SESSION_SECRET` on Vercel + Redeploy invalidates every old session. The Log out button only clears the cookie in that browser; if a cookie may have leaked, change `SESSION_SECRET`.
- Comparison uses `timingSafeEqual` on hashes. A wrong password is delayed by 0.8 s. Each IP is blocked for the rest of a 15-minute window after 5 wrong attempts (in-memory counter per server instance, only an extra layer; the main defence is a long password).
- Security headers for every page are set in `next.config.ts`: `frame-ancestors 'self'` / `X-Frame-Options`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`.
- Access is checked at 3 layers: the layout `app/admin/(protected)/layout.tsx`, each server action (`requireAdmin()`), and the upload API (`isAdmin()`).
- `app/admin/layout.tsx` has `dynamic = "force-dynamic"` so admin pages are never built statically.

## Accounts (`lib/accounts.ts`, `/admin/users`)
- Supabase table `accounts` (id = username = invite address, name, scrypt password hash, disabled, ver, created_at); `.data/accounts.json` locally. Ids are lower-case letters, digits and dashes, 2 to 30 characters, and can't be a site route (`admin`, `api`, `og`, `main`...).
- Session cookie v3: `<created>.<account id>.<ver>.<HMAC>`. For friends the server re-reads the account on each request (`currentUser()`, cached per request): a locked, deleted or password-changed account (ver bumped) is signed out everywhere. The owner's signature still includes the `ADMIN_PASSWORD` fingerprint.
- The owner page creates accounts with a generated password and shows a ready-to-send message (admin URL, username, password, invite URL) once; Reset password makes a new one; Lock keeps the data but blocks login and makes `/<id>` a 404; Delete removes the account, their guests (with replies, opens and check-in files) and their saved content. Uploaded album photos stay in Blob.
- A new account starts from `starterInvite(name)`: their name, no photos, neutral texts, date placeholder.
- Every store function is scoped by owner: `guests.owner` (default `main`), and replies/opens/check-ins are filtered through the guest's owner with a PostgREST inner join. Single-row admin actions (approve, delete, check-in photo) check the row's guest belongs to the logged-in account.
- Guest links of a friend are signed with their account id mixed in, so a link only opens the invite it was made for; the owner's links are signed exactly as before, so links already sent keep working. Guest actions (RSVP, guestbook, check-in upload) look the guest up by id and verify the signature against that guest's owner.

## Invite content (`lib/content.ts`)
- `getInvite(owner)`: reads `config/invite.json` (owner) or `config/invites/<id>.json` (friends) from Vercel Blob (`get(..., { useCache: false })` to always be fresh), then `normalize()` merges it with the defaults in `lib/invite.ts`. On error or when nothing is saved, the defaults are used. `React.cache` makes each request read it only once.
- `saveInvite()`: `normalize()` then `put()` overwrites the file (public, no random suffix).
- `normalize()` validates every field: trims lengths, strips control characters, the date must be `YYYY-MM-DDTHH:MM:SS+07:00`, duration 15 to 720 minutes, the template must be in the list (old ids are mapped), links must be http(s), photos may only be `/photos/...`, `/uploads/...` or `https://*.public.blob.vercel-storage.com` URLs. At most 16 album photos.
- Locally (no `BLOB_READ_WRITE_TOKEN`, not production): saves to `.data/invite.json` (gitignored).
- Production without Blob: the card runs with the default content, the Save button is disabled and the page explains how to enable Blob.

## Photos
- The browser shrinks photos to at most 2000px and exports JPEG 85% (stripping EXIF, including GPS) before uploading. Chrome cannot read HEIC: the user is told to convert to JPG.
- Production: uploads go straight from the browser to Blob with `upload()` from `@vercel/blob/client`. `app/admin/api/upload/route.ts` only issues the token (login required), limited to JPEG/PNG/WebP, 8 MB, path `photos/...` with a random suffix.
- Locally: the file is POSTed to the same route and saved to `public/uploads/` (gitignored).
- Removing a photo from the album does **not** delete the file on Blob (kept simple). Hobby includes 1 GB; a 2000px photo is about 300 to 600 KB, so there is plenty of room.

## Admin language
The admin pages are bilingual too (strings in `lib/admin-dict.ts`). The EN / VI button in the admin menu sets the same `lang` cookie as the invite. The printed QR image uses the language of the guest's link, not the admin's.

## Content page (`/admin/content`)
Two modes, switched at the top:
- **Edit on the card** (default): the real card in a phone frame (`/admin-preview?edit=1`) with a panel beside it (below on phones). In edit mode `Preview.tsx` tags elements whose text matches a content field (name, nickname, degree, school, class, date, venue, address, city, invitation text, letter) or whose image is a content photo (portrait, stamp, album item) with `data-kg`, outlines them on hover, and posts `kg-pick` to the editor when clicked. The panel then shows the fields for that group (e.g. name + nickname + self pronoun); edits post back to the iframe and show immediately. Envelopes and gift boxes open automatically in edit mode (`data-kg-open` on `<html>`, read by `useEnvelope`) and links inside the card don't navigate. With nothing picked, the panel offers the default template, "Add photos to album" and a pointer to the full form. Matching is by text, so a template that combines two fields in one line tags only one of them; everything is also in the full form.
- **Full form**: the original form below, plus the Preview button.

### Full form
Default template, graduate, date and venue, invitation text (`{guest}`), letter, main photo (click the photo to pick the crop focal point `position`), stamp photo, album (captions, wide photos, reorder, delete, add several), contact button, Zalo / Messenger / phone for the guests' Reply sheet (cleaned on save: a phone number or zalo.me link, a Facebook username or m.me link, a phone number), default way to address guests, message sent with the link. An "English version" section holds the English copy of the texts (`invite.en`), each field showing the Vietnamese text as a placeholder; every album photo also has an English caption. Empty English fields fall back to Vietnamese. Warns before leaving with unsaved changes.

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
Lists messages waiting for approval first, then the ones shown on the invite. Approve shows a message on every signed invite, Hide takes it back, Delete removes it for good (after a confirmation).

## Stats (`/admin/stats`)
Totals (guests, opened, coming, not coming, total people = guests coming plus the people they bring), then one row per guest: opens (count, first and last time), their reply, and how many guestbook messages and check-in photos they sent. Guests who replied come first, then those who opened, each newest first. Opens come from the `opens` table; the admin's own visits while logged in are never counted. Times are shown in Vietnam time.

## Check-in photos (`/admin/checkins`)
Photos guests sent, newest first, with the guest's name and time. Images load through `/admin/api/checkin/<id>`, which requires login and redirects to a Supabase link that expires after 60 seconds, so the bucket stays private. Delete removes the file and the row. The page shows the window in which guests can send photos; the admin can test any time by opening a guest's link while logged in.

## Live preview on the content page
The **Preview** button next to Save opens a panel (full screen on phones, a side panel on wide screens) with a phone-sized iframe of `/admin-preview`. The editor posts the unsaved draft to it with `postMessage` (same origin only, debounced 250 ms); the iframe runs `buildView()` in the browser and renders the chosen template, sample guest and language. Nothing is saved until Save.

## Send invites page (`/admin`)
Layout follows the mockup in `ux/link-generator`: three tabs on the left, a live preview on the right (below on phones, with a fixed Copy bar).
- **One guest**: title chips (or type another), big name field, template and language, message tone (Casual / Polite, picked from the title; polite for thầy, cô, chú, bác, ông, bà...), editable message with `{guest}`, `{call}`, `{link}`. **Copy invitation** makes the signed link the first time (reusing the stored guest if the same name, template and language already exist) and copies message + link. The toast offers **Mark as sent**.
- **Many**: paste one name per line; lines are parsed as you type, titles can be changed per line, duplicates (in the paste or already in the list) are skipped.
- **Guests**: progress bar of sent / all, search, filter all / not sent / sent, tap the circle to mark sent, copy, QR, delete. Sent marks live in this browser only (localStorage `killiggrad.sent`).
- The preview shows the chosen template's real opening screen with the guest's name (tap it to open, Replay to see it again; a sample name until one is typed) and the chat bubble with the message and the real `/og` image (generic until the link exists).
