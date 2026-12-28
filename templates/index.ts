/* Template registry. To add a template:
   1. Create templates/<id>/ with a component that accepts { view: InviteView } (see lib/view.ts).
   2. Register the component here and add its name, description and colour to lib/templates-meta.ts.
   3. Add its 9:16 export poster in app/og/poster/posters/<id>.tsx and list it in app/og/poster/Poster.tsx.
   The id is used in links (?m=<id>) and in lib/invite.ts (template). */
import type { ComponentType } from "react";
import dynamic from "next/dynamic";
import type { InviteView } from "@/lib/view";
import { normalizeTemplateId } from "@/lib/templates-meta";

// Dynamic import: only the fonts, CSS and JS of the template being shown are downloaded.
const components: Record<string, ComponentType<{ view: InviteView }>> = {
  film: dynamic(() => import("./film/FilmCard")),
  diary: dynamic(() => import("./diary/DiaryCard")),
  mixtape: dynamic(() => import("./mixtape/MixtapeCard")),
  terminal: dynamic(() => import("./terminal/TerminalCard")),
  boarding: dynamic(() => import("./boarding/BoardingCard")),
  schoolyard: dynamic(() => import("./schoolyard/SchoolyardCard")),
  timetable: dynamic(() => import("./timetable/TimetableCard")),
  cute: dynamic(() => import("./cute/CuteCard")),
  trailer: dynamic(() => import("./trailer/TrailerCard")),
  viewfinder: dynamic(() => import("./viewfinder/ViewfinderCard")),
  neon: dynamic(() => import("./neon/NeonCard")),
  telegram: dynamic(() => import("./telegram/TelegramCard")),
  album: dynamic(() => import("./album/AlbumCard")),
  vinyl: dynamic(() => import("./vinyl/VinylCard")),
  typewriter: dynamic(() => import("./typewriter/TypewriterCard")),
  library: dynamic(() => import("./library/LibraryCard")),
  ticket: dynamic(() => import("./ticket/TicketCard")),
  clapper: dynamic(() => import("./clapper/ClapperCard")),
  silent: dynamic(() => import("./silent/SilentCard")),
  drivein: dynamic(() => import("./drivein/DriveinCard")),
  storyboard: dynamic(() => import("./storyboard/StoryboardCard")),
  ide: dynamic(() => import("./ide/IdeCard")),
  pixel: dynamic(() => import("./pixel/PixelCard")),
  blueprint: dynamic(() => import("./blueprint/BlueprintCard")),
  retroos: dynamic(() => import("./retroos/RetroosCard")),
  circuit: dynamic(() => import("./circuit/CircuitCard")),
  waxseal: dynamic(() => import("./waxseal/WaxsealCard")),
  stamps: dynamic(() => import("./stamps/StampsCard")),
  darkroom: dynamic(() => import("./darkroom/DarkroomCard")),
  award: dynamic(() => import("./award/AwardCard")),
  chat: dynamic(() => import("./chat/ChatCard")),
};

export function getTemplate(requested: string | undefined, fallback: string) {
  const id = normalizeTemplateId(requested);
  const key = id && components[id] ? id : components[fallback] ? fallback : "film";
  return { id: key, Component: components[key] };
}
