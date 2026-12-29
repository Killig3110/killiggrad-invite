# 1. Overview

## Goal
The owner (Huỳnh Thanh Duy, display name "Phat" on Claude, called the **admin**) graduated in Information Technology from HCMUTE and wants to send digital invitations to friends and family (the **guests**).

- Each guest gets a personal link. Opening it, the card addresses them by name and Vietnamese honorific (with diacritics), e.g. "Thân gửi anh Tuấn" ("Dear Tuấn").
- Pasting the link into Zalo/Messenger must show a preview image with the guest's name.
- Style: vintage, nostalgic, film photos, running photo strips. Mobile-first.
- **Free hosting only.**
- Guests need no account. Only the admin logs in.

## Scope history
1. **2026-11-23**: the first idea was a platform where many people make their own invitations (editor, dashboard, login, Postgres, R2...). An architecture, UX and schema proposal existed (artifact on claude.ai) but was **never approved or built**.
2. **2026-11-23**: narrowed: v1 is mainly Thanh Duy's own invitation, on free hosting.
3. **2026-12-12**: **platform dropped entirely.** Just one invitation page plus a tool to create links per guest name.
4. The first version was static HTML (PR 1). Thanh Duy asked "why not React/Next" and chose **Next.js** (to get a per-guest preview image).
5. The first design (navy, cream, gold) was rejected as ugly. Redone in a vintage/film style. Thanh Duy approved **4 templates**: Film roll, Diary, Newspaper, Mixtape (PR 2, PR 3). The "Classic" (navy) template was deleted.
6. Thanh Duy wanted "both": each guest is assigned a template (the link generator rotates through them), and the card has a **Change template** button.
7. Thanh Duy wanted **roles**: admin and guest. The home page is only the card; the link generator and the content editor need a password. Chosen approach: **password-protected `/admin` + a form to edit content and photos, stored on Vercel Blob** (PR 4).
8. **2026-12-12**: Newspaper and Poster templates removed, Schoolyard, Timetable and Cute added (PR 9). Calendar button and per-guest QR codes added (PR 8). Movie trailer, Viewfinder and Neon night added (PR 11).
9. **2026-12-12**: code, docs and PR text moved to English; guest-facing text to become bilingual Vietnamese/English with a language switch.
10. **2026-12-12**: Thanh Duy approved a feature package: signed guest links, a guest list on the server, RSVP, a guestbook moderated by the admin, open tracking with a visible note, contact buttons (Zalo, Messenger, phone), private check-in photos and an admin stats page. Storage: Supabase free tier. Split into small PRs; the first one adds signed links and the guest list.
11. **2026-12-12**: guest UI redesign: a button row in each template's colours with a hint arrow (Reply / Today), contact buttons out of the sheet, wishes without approval rising like live-stream comments, notifications in admin and on the invite, English optional per invite.
12. **2026-12-12**: admin redesigned in a modern flat style (no gradients, the owner dislikes them) with a sidebar; scrollbars hidden everywhere; a public home page with every style as a live sample and a "Request an account" email button replaces the invite for visitors without a link.
13. **2026-12-28**: Thanh Duy found 11 templates too few and asked for 15 more in vintage, cinema and IT styles: Telegram, Photo album, Vinyl, Typewriter, Library card; Cinema ticket, Film set, Silent film, Drive-in, Storyboard; Code editor, 8-bit game, Blueprint, Retro computer, Circuit board. All original designs, none copying a real film, brand or operating system.
14. **2026-12-28**: Thanh Duy asked for 20 new templates instead of 15 and wanted to check the list first; after approving it, 5 more were added: Wax seal letter, Stamp album (vintage); Darkroom, Award night (cinema); Chat (IT). 31 templates in total. The award trophy is an original star, not any real award; the chat design is not modelled on any real app.
15. **2026-12-29**: Thanh Duy asked how to count who is coming from a link posted for many people (family, Facebook). Added open links: each person types their name and party size when replying and becomes their own row in Guests and Stats. Needs `guests.via` (supabase/schema.sql).

## Settled decisions (don't change without asking Thanh Duy)
- Next.js App Router, deployed on Vercel Hobby. Guest data (guest list, and later RSVP, guestbook, opens, check-ins) lives in Supabase (free tier, Postgres), called through its REST API with a server-only key.
- 26 templates (see 02), default template `film`. Newspaper and Poster were dropped because Thanh Duy didn't like them (so the 2026-12-28 batch has a Photo album instead of a newspaper).
- Guest links are signed (HMAC with `GUEST_LINK_SECRET`), so nobody can change the name in a link. Every link belongs to a guest saved on the server. Free-text `?name=` links only work on a developer's machine.
- The admin logs in with a single password (environment variable), no user accounts.
- Invite content and photos are stored on Vercel Blob (free), with defaults in code.

## Working with Thanh Duy
- Thanh Duy writes in Vietnamese; reply in Vietnamese.
- Wants to discuss big decisions first (architecture, design changes).
- Wants a PR for every change ("tạo pr đi"); Thanh Duy merges them (an automated review/merge task may also merge).
- Wants the UI checked with Playwright against the mockups.

## Conventions
- **English** for code identifiers, comments, docs, commit messages, branch names and PR titles/descriptions.
- **Guest-facing text** (and admin UI text) is bilingual: Vietnamese (default) and English. Never hard-code display text in one language only.
- Routes and query parameters are English. Old Vietnamese paths keep working through redirects in `next.config.ts`; old template ids through `normalizeTemplateId()` in `lib/templates-meta.ts`.
- **Vercel Hobby allows 100 deploys a day** and every push to a PR branch triggers a preview deploy. Type-check and build locally (`npx tsc --noEmit`, `npx next build`), batch commits, and push as rarely as possible. No push-then-fix loops.
