/* Picks the 9:16 poster design of a template (app/og/poster/posters/<id>.tsx). */
import type { ComponentType } from "react";
import type { PosterProps } from "./shared";
import film from "./posters/film";
import diary from "./posters/diary";
import mixtape from "./posters/mixtape";
import terminal from "./posters/terminal";
import boarding from "./posters/boarding";
import schoolyard from "./posters/schoolyard";
import timetable from "./posters/timetable";
import cute from "./posters/cute";
import trailer from "./posters/trailer";
import viewfinder from "./posters/viewfinder";
import neon from "./posters/neon";
import { morePosters } from "./posters/more";

const posters: Record<string, ComponentType<PosterProps>> = { film, diary, mixtape, terminal, boarding, schoolyard, timetable, cute, trailer, viewfinder, neon, ...morePosters };

export const posterIds = Object.keys(posters);

export default function Poster({ id, ...props }: PosterProps & { id: string }) {
  const P = posters[id] ?? film;
  return <P {...props} />;
}
