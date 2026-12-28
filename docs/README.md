# KilligGrad project docs (graduation invitation)

These docs are enough for a new person (or an AI) to understand the project and keep working without asking again.

| File | Contents |
|---|---|
| [01-overview.md](01-overview.md) | Goals, scope, how the scope changed, settled decisions, working conventions |
| [02-architecture.md](02-architecture.md) | Stack, folder layout, data flow, link format, templates, preview image |
| [03-admin-and-storage.md](03-admin-and-storage.md) | Admin area, login, storing content and photos on Vercel Blob, security |
| [04-deploy-and-operations.md](04-deploy-and-operations.md) | Vercel deploy, environment variables, running locally, Playwright testing |
| [05-invite-content.md](05-invite-content.md) | The owner's real details we already have, what is missing, photo sources |
| [06-todo.md](06-todo.md) | Open work, known limitations, later ideas |

Quick summary: a graduation invitation site (Next.js 16 on Vercel Hobby, free). The owner goes to `/admin` (password protected) to create a personal link for each guest and edit the content and photos. A guest opening their link sees a card that addresses them by name, in one of 26 templates (vintage: Film roll, Diary, Mixtape, Telegram, Photo album, Vinyl, Typewriter, Library card; newer: Terminal, Boarding pass, Schoolyard, Timetable, Cute; cinema: Movie trailer, Viewfinder, Neon night, Cinema ticket, Film set, Silent film, Drive-in, Storyboard; tech: Code editor, 8-bit game, Blueprint, Retro computer, Circuit board).

Live site: https://killiggrad-invite.vercel.app · Repo: `Killig3110/killiggrad-invite` (private).
