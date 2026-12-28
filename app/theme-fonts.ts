/* Heading fonts of the template themes (app/themes.css), for the admin and the public home page.
   Not preloaded: a file is only downloaded when its theme is on. */
import { Alfa_Slab_One, Anton, Anybody, Baloo_2, Barlow_Condensed, Be_Vietnam_Pro, Bungee, Bungee_Inline, Chakra_Petch, Chivo_Mono, Cormorant_Garamond, EB_Garamond, Fraunces, Geologica, JetBrains_Mono, Lexend, Old_Standard_TT, Oswald, Patrick_Hand, Playfair_Display, Playfair_Display_SC, Playpen_Sans, Roboto_Mono, Saira_Condensed, Space_Grotesk, Space_Mono, Spectral, Tiny5, Unbounded, Yeseva_One } from "next/font/google";

const th0 = Fraunces({
  subsets: ["latin", "vietnamese"],
  weight: ["600"],
  variable: "--th-film",
  preload: false,
});
const th1 = Patrick_Hand({
  subsets: ["latin", "vietnamese"],
  weight: "400",
  variable: "--th-diary",
  preload: false,
});
const th2 = Bungee({
  subsets: ["latin", "vietnamese"],
  weight: "400",
  variable: "--th-mixtape",
  preload: false,
});
const th3 = JetBrains_Mono({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "700"],
  variable: "--th-mono",
  preload: false,
});
const th4 = Space_Mono({
  subsets: ["latin", "vietnamese"],
  weight: ["700"],
  variable: "--th-boarding",
  preload: false,
});
const th5 = Baloo_2({
  subsets: ["latin", "vietnamese"],
  weight: ["700", "800"],
  variable: "--th-round",
  preload: false,
});
const th6 = Lexend({
  subsets: ["latin", "vietnamese"],
  weight: ["600"],
  variable: "--th-timetable",
  preload: false,
});
const th7 = Anton({
  subsets: ["latin", "vietnamese"],
  weight: "400",
  variable: "--th-trailer",
  preload: false,
});
const th8 = Chakra_Petch({
  subsets: ["latin", "vietnamese"],
  weight: ["600"],
  variable: "--th-viewfinder",
  preload: false,
});
const th9 = Unbounded({
  subsets: ["latin", "vietnamese"],
  weight: ["600"],
  variable: "--th-neon",
  preload: false,
});
const th10 = Old_Standard_TT({
  subsets: ["latin", "vietnamese"],
  weight: ["700"],
  variable: "--th-telegram",
  preload: false,
});
const th11 = Spectral({
  subsets: ["latin", "vietnamese"],
  weight: ["800"],
  variable: "--th-album",
  preload: false,
});
const th12 = Yeseva_One({
  subsets: ["latin", "vietnamese"],
  weight: "400",
  variable: "--th-vinyl",
  preload: false,
});
const th13 = Chivo_Mono({
  subsets: ["latin", "vietnamese"],
  weight: ["700"],
  variable: "--th-typewriter",
  preload: false,
});
const th14 = EB_Garamond({
  subsets: ["latin", "vietnamese"],
  weight: ["600"],
  variable: "--th-library",
  preload: false,
});
const th15 = Oswald({
  subsets: ["latin", "vietnamese"],
  weight: ["600"],
  variable: "--th-ticket",
  preload: false,
});
const th16 = Barlow_Condensed({
  subsets: ["latin", "vietnamese"],
  weight: ["700"],
  variable: "--th-clapper",
  preload: false,
});
const th17 = Cormorant_Garamond({
  subsets: ["latin", "vietnamese"],
  weight: ["700"],
  variable: "--th-silent",
  preload: false,
});
const th18 = Bungee_Inline({
  subsets: ["latin", "vietnamese"],
  weight: "400",
  variable: "--th-drivein",
  preload: false,
});
const th19 = Playpen_Sans({
  subsets: ["latin", "vietnamese"],
  weight: ["600"],
  variable: "--th-storyboard",
  preload: false,
});
const th20 = Roboto_Mono({
  subsets: ["latin", "vietnamese"],
  weight: ["700"],
  variable: "--th-ide",
  preload: false,
});
const th21 = Tiny5({
  subsets: ["latin", "vietnamese"],
  weight: "400",
  variable: "--th-pixel",
  preload: false,
});
const th22 = Saira_Condensed({
  subsets: ["latin", "vietnamese"],
  weight: ["700"],
  variable: "--th-blueprint",
  preload: false,
});
const th23 = Anybody({
  subsets: ["latin", "vietnamese"],
  weight: ["800"],
  variable: "--th-retroos",
  preload: false,
});
const th24 = Space_Grotesk({
  subsets: ["latin", "vietnamese"],
  weight: ["700"],
  variable: "--th-circuit",
  preload: false,
});
const th25 = Playfair_Display({
  subsets: ["latin", "vietnamese"],
  weight: ["700"],
  variable: "--th-waxseal",
  preload: false,
});
const th26 = Alfa_Slab_One({
  subsets: ["latin", "vietnamese"],
  weight: "400",
  variable: "--th-stamps",
  preload: false,
});
const th27 = Geologica({
  subsets: ["latin", "vietnamese"],
  weight: ["800"],
  variable: "--th-darkroom",
  preload: false,
});
const th28 = Playfair_Display_SC({
  subsets: ["latin", "vietnamese"],
  weight: ["700"],
  variable: "--th-award",
  preload: false,
});
const th29 = Be_Vietnam_Pro({
  subsets: ["latin", "vietnamese"],
  weight: ["700"],
  variable: "--th-chat",
  preload: false,
});
export const themeFonts = [th0, th1, th2, th3, th4, th5, th6, th7, th8, th9, th10, th11, th12, th13, th14, th15, th16, th17, th18, th19, th20, th21, th22, th23, th24, th25, th26, th27, th28, th29]
  .map((f) => f.variable)
  .join(" ");
