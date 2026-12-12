# Graduation invitation + per-guest link generator

Next.js (App Router), no database; content edited in admin is stored on Vercel Blob.

Full docs (background, architecture, deploy, to-do): [docs/](docs/README.md). Deployed for free on **Vercel (Hobby plan)**.

- `/` the invitation. Reads the guest's name from the `?to=...` link and addresses them by name. 11 templates: Film roll (`film`), Diary (`diary`), Mixtape (`mixtape`), Terminal (`terminal`), Boarding pass (`boarding`), Schoolyard (`schoolyard`), Timetable (`timetable`), Cute (`cute`), Movie trailer (`trailer`), Viewfinder (`viewfinder`), Neon night (`neon`).
- `/admin` the owner's area (password required): create a link for each guest, and edit the details and photos at `/admin/content`. (The old `/tao-link`, `/admin/dang-nhap` and `/admin/thong-tin` paths redirect here.)
- `/og?to=...` a 1200×630 preview image with the guest's name, shown when the link is pasted into Zalo/Messenger/Facebook.

## Templates
- The default template is `template` in `lib/invite.ts`.
- Each guest can get their own template: pick it at `/admin` (bulk creation rotates through them). The template is packed into the `?to=` token, or add `&m=schoolyard` to the link.
- The card has a **Change template** button so guests can try other templates; their name stays the same.
- New template: create `templates/<id>/` with a component accepting `{ view: InviteView }` (`lib/view.ts`), register it in `templates/index.ts` and `lib/templates-meta.ts`.

## Editing the invite
Go to **`/admin/content`**, edit, then Save (Vercel Blob must be enabled, see below). `lib/invite.ts` is only the default content used until something is saved: name, major, school, date, venue, invitation text, letter, photos, Zalo/Messenger link. The date is still sample data; the photos are the test set in `public/photos/test/`.

### Adding photos in code (optional)
1. Put photos in `public/photos/`, e.g. `public/photos/portrait.jpg`.
2. In `lib/invite.ts`, under `photos`:
   - `portrait`: the main photo. `position` (e.g. `"50% 30%"`) picks the part kept when cropping.
   - `stamp`: the small photo on the envelope stamp (Film roll template).
   - `gallery`: one `{ src, caption }` per photo. Order is the order on the film strip; the first 5 go on the polaroid board, `wide: true` makes a photo span the row.
3. An empty `""` photo shows a placeholder frame. Next.js optimises images; originals around 2000px are enough.

## How links work
`https://your-site/?to=<payload>.<signature>`: the payload is "honorific|name|template|lang|id" (UTF-8, base64url), so Vietnamese names with diacritics survive, and the signature (HMAC with `GUEST_LINK_SECRET`) stops anyone from changing the name. Links are made in `/admin`, which saves each guest to the guest list (Supabase). A link with a missing or wrong signature shows a generic greeting. Hand-typed `?title=anh&name=Tuấn` links only work when running locally.

The invite is bilingual (Vietnamese by default, English with the EN / VI button, remembered per browser). The admin chooses the language of each guest's link and can edit the English texts under "English version". Details: `docs/02-architecture.md`, section Languages.

## Running locally
```bash
npm install
ADMIN_PASSWORD=local-test-password-123 SESSION_SECRET=$(openssl rand -base64 32) npm run dev   # http://localhost:3000/admin
```

## Deploying to Vercel (free)
1. Go to https://vercel.com/new, sign in with GitHub, pick this repo, click Deploy (no configuration needed).
2. Settings > Environment Variables: add `ADMIN_PASSWORD` (admin password, at least 16 characters) and `SESSION_SECRET` (random string of at least 32 characters, from `openssl rand -base64 32`).
3. Storage > Create Database > Blob (Public) > Connect to the project.
4. Create a free Supabase project, run `supabase/schema.sql`, and add `GUEST_LINK_SECRET`, `SUPABASE_URL`, `SUPABASE_SECRET_KEY` (steps in `docs/04-deploy-and-operations.md`). Then Redeploy.
5. Open `https://<project-name>.vercel.app/admin` to log in, create links and edit the details.
6. With a custom domain, set `NEXT_PUBLIC_SITE_URL=https://your-domain` so preview images use it.
