# 4. Deploy and operations

## Vercel (Hobby plan, free)
The project is connected to the GitHub repo. Every merge into `main` deploys automatically; every push to a PR branch creates a preview deploy.

**Deploy budget:** Hobby allows 100 deploys per day. Type-check and build locally before pushing, batch commits, and push each PR branch as few times as possible.

`main` is protected: changes go through PRs, and the Vercel check must pass.

### Environment variables (Vercel > Project > Settings > Environment Variables)
| Variable | Required | Meaning |
|---|---|---|
| `ADMIN_PASSWORD` | Yes (for admin) | Admin password, at least 16 characters |
| `SESSION_SECRET` | Yes (for admin) | Login cookie signing key, random string of at least 32 characters (`openssl rand -base64 32`). Changing it logs out everywhere |
| `GUEST_LINK_SECRET` | Yes (to make links) | Guest link signing key, random string of at least 32 characters, different from `SESSION_SECRET`. Changing it invalidates every link already sent |
| `SUPABASE_URL` | Yes (to make links) | Project URL, `https://<ref>.supabase.co` (Supabase > Project Settings > Data API) |
| `SUPABASE_SECRET_KEY` | Yes (to make links) | Secret key `sb_secret_...` (Supabase > Project Settings > API Keys > Secret keys). Server only: never give it a `NEXT_PUBLIC_` name or paste it anywhere else |
| `BLOB_READ_WRITE_TOKEN` | Yes (to save) | Added by Vercel when a Blob store is connected to the project |
| `SUPABASE_PUBLISHABLE_KEY` | Recommended | Publishable key `sb_publishable_...` (Supabase > Project Settings > API Keys). Safe to show in the browser: it turns on live updates (chat, wishes, photos and the admin menu update at once through Supabase Realtime). Without it, pages check every 5 to 30 seconds as before |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` | No | Push notification keys. Leave unset: the server makes a key pair once and keeps it in Supabase (`push_keys`). Set them only to use your own pair (`npx web-push generate-vapid-keys`); changing them means each device turns the bell off and on again |
| `CRON_SECRET` | Recommended | Random string of at least 16 characters (`openssl rand -base64 32`). Vercel sends it to `/api/cron/purge` (daily, set in `vercel.json`), which hard-deletes friend accounts whose 3-day countdown has ended. Without it, overdue accounts are still purged whenever the main admin opens `/admin/users` |
| `ACCOUNT_REQUEST_EMAIL` | No | Where the home page's "Request an account" button sends its email. Defaults to the address in `lib/landing.ts` |
| `NEXT_PUBLIC_SITE_URL` | No | Set when using a custom domain so preview images use it. Defaults to `VERCEL_PROJECT_PRODUCTION_URL` |

Environment variable changes only take effect after a **Redeploy**.

### Enable Vercel Blob (once)
1. Vercel > project > **Storage** tab > Create Database > **Blob**.
2. Choose **Public** access (photos need public URLs to show on the card), Create.
3. Connect it to the project (Production environment, optionally Preview).
4. Redeploy.

### Set up Supabase (once, free)
1. Go to https://supabase.com, sign in with GitHub.
2. **New project**: any name, a strong database password (save it somewhere; the site does not use it), region **Southeast Asia (Singapore)**, Free plan. Wait about a minute.
3. **SQL Editor** > New query > paste the whole of `supabase/schema.sql` > **Run**. It is safe to run again: when a later PR adds tables to the file, paste and run the whole file again.
4. **Project Settings > Data API**: copy the Project URL into `SUPABASE_URL`.
5. **Project Settings > API Keys > Secret keys**: create or reveal a secret key (`sb_secret_...`) and copy it into `SUPABASE_SECRET_KEY`. Do not use the publishable key.
6. Add `GUEST_LINK_SECRET` (`openssl rand -base64 32`), `SUPABASE_URL` and `SUPABASE_SECRET_KEY` on Vercel for **Production and Preview**.

Set the variables **before** merging the PR that needs them: the merge's own deploy then picks them up, which saves a Redeploy (deploy budget).

## Running locally
```bash
npm install
ADMIN_PASSWORD=local-test-password-123 SESSION_SECRET=$(openssl rand -base64 32) npm run dev   # http://localhost:3000/admin
```
Without Blob, content is saved to `.data/invite.json` and photos to `public/uploads/`. Without Supabase, guests are saved to `.data/guests.json`, and without `GUEST_LINK_SECRET` links are signed with a throwaway development key. To try with the real Blob: `vercel env pull .env.local`.

Before opening a PR: `npx tsc --noEmit` and `npx next build`.

## UI testing with Playwright
Thanh Duy wants the UI compared with the mockups using Playwright. Approach used so far:
- Run the app (`next start` or `next dev`) and serve the mockup folder with a static server.
- Capture at 390x844 (phone) and 1366x880 (desktop), compare by eye, check there is no horizontal overflow (`scrollWidth <= innerWidth`) and no console errors.
- Admin flow tested: `/tao-link` redirects to login, a wrong password shows an error, the right one opens `/admin`, edit the name and date, change the default template, add a photo, Save, open `/` and see the new name, `/og` returns 200, the upload API returns 401 when logged out, Log out.

## Notes for Claude's cloud environment
- `drive.google.com` and `*.vercel.app` are blocked in the shell; use the cloud browser to view them.
- Only `gh api` (REST) works for GitHub. Vercel deploy status: `gh api repos/Killig3110/killiggrad-invite/commits/<sha>/status`.
