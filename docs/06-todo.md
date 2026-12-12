# 6. To do

## For Thanh Duy
- [ ] Set `ADMIN_PASSWORD` and enable Vercel Blob (see 04), then Redeploy.
- [ ] Send the missing details and photos (see 05), or enter them at `/admin/content`.
- [ ] Review the mockup of the new link generator page (https://claude.ai/artifact/C6jibXJk59izBPBQGxSNmf).

## Possible next work
- Redesign the link generator page following the vintage mockup.
- Delete old photo files on Blob when they are removed from the album.
- Preview the card inside the admin form (currently opens a new tab).
- Per-template `/og` preview images (the `?t=` parameter exists; all templates currently share the envelope style).
- RSVP / guest messages (needs storage: Blob or a free DB such as Neon/Supabase). A feature package for RSVP, guestbook, check-in and stats is in progress.

## Known limitations
- Anyone who edits a link can change the displayed name (the name is in the link, unsigned).
- The history of created links is stored only in the browser that created them.
- Zalo/Messenger cache preview images: after editing the content, already-sent links may show the old image for a while.
- One shared admin password, no multiple accounts.
