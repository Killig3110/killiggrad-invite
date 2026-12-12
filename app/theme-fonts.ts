/* Heading fonts of the template themes (app/themes.css), for the admin and the public home page.
   Not preloaded: a file is only downloaded when its theme is on. */
import { Anton, Baloo_2, Bungee, Chakra_Petch, Fraunces, JetBrains_Mono, Lexend, Patrick_Hand, Space_Mono, Unbounded } from "next/font/google";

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
export const themeFonts = [th0, th1, th2, th3, th4, th5, th6, th7, th8, th9]
  .map((f) => f.variable)
  .join(" ");
