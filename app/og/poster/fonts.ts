/* Fonts of the 9:16 posters: the same families the templates use, so a poster looks like its card.
   Not preloaded: only the fonts of the poster being drawn are downloaded. */
import {
  Anton,
  Baloo_2,
  Be_Vietnam_Pro,
  Bungee,
  Chakra_Petch,
  Dancing_Script,
  Fraunces,
  Inter,
  Itim,
  JetBrains_Mono,
  Lexend,
  Mali,
  Manrope,
  Nunito,
  Pangolin,
  Patrick_Hand,
  Playfair_Display,
  Quicksand,
  Space_Mono,
  Tilt_Neon,
  Unbounded,
  VT323,
  Alfa_Slab_One,
  Geologica,
  Old_Standard_TT,
  Yeseva_One,
  Chivo_Mono,
  EB_Garamond,
  Oswald,
  Barlow_Condensed,
  Cormorant_Garamond,
  Great_Vibes,
  Bungee_Inline,
  Playpen_Sans,
  Roboto_Mono,
  Tiny5,
  Saira_Condensed,
  Anybody,
  Space_Grotesk,
  Pinyon_Script,
  Charm,
} from "next/font/google";

const vietnam = Be_Vietnam_Pro({ subsets: ["latin", "vietnamese"], preload: false, weight: ["400", "500", "700", "800"] });
const fraunces = Fraunces({ subsets: ["latin", "vietnamese"], preload: false, weight: ["500", "700", "900"] });
const dancing = Dancing_Script({ subsets: ["latin", "vietnamese"], preload: false, weight: ["700"] });
const spaceMono = Space_Mono({ subsets: ["latin", "vietnamese"], preload: false, weight: ["400", "700"] });
const patrick = Patrick_Hand({ subsets: ["latin", "vietnamese"], preload: false, weight: "400" });
const baloo = Baloo_2({ subsets: ["latin", "vietnamese"], preload: false, weight: ["600", "700", "800"] });
const bungee = Bungee({ subsets: ["latin", "vietnamese"], preload: false, weight: "400" });
const vt323 = VT323({ subsets: ["latin", "vietnamese"], preload: false, weight: "400" });
const jetbrains = JetBrains_Mono({ subsets: ["latin", "vietnamese"], preload: false, weight: ["400", "700", "800"] });
const pangolin = Pangolin({ subsets: ["latin", "vietnamese"], preload: false, weight: "400" });
const nunito = Nunito({ subsets: ["latin", "vietnamese"], preload: false, weight: ["600", "800", "900"] });
const lexend = Lexend({ subsets: ["latin", "vietnamese"], preload: false, weight: ["400", "600", "800"] });
const itim = Itim({ subsets: ["latin", "vietnamese"], preload: false, weight: "400" });
const mali = Mali({ subsets: ["latin", "vietnamese"], preload: false, weight: ["500", "700"] });
const quicksand = Quicksand({ subsets: ["latin", "vietnamese"], preload: false, weight: ["500", "700"] });
const anton = Anton({ subsets: ["latin", "vietnamese"], preload: false, weight: "400" });
const playfair = Playfair_Display({ subsets: ["latin", "vietnamese"], preload: false, weight: ["400", "700"], style: ["normal", "italic"] });
const inter = Inter({ subsets: ["latin", "vietnamese"], preload: false, weight: ["400", "600", "800"] });
const chakra = Chakra_Petch({ subsets: ["latin", "vietnamese"], preload: false, weight: ["500", "700"] });
const manrope = Manrope({ subsets: ["latin", "vietnamese"], preload: false, weight: ["500", "700", "800"] });
const tiltNeon = Tilt_Neon({ subsets: ["latin", "vietnamese"], preload: false, weight: "400" });
const unbounded = Unbounded({ subsets: ["latin", "vietnamese"], preload: false, weight: ["600", "800"] });

const oldStandard = Old_Standard_TT({ subsets: ["latin", "vietnamese"], preload: false, weight: ["400", "700"] });
const yeseva = Yeseva_One({ subsets: ["latin", "vietnamese"], preload: false, weight: "400" });
const chivoMono = Chivo_Mono({ subsets: ["latin", "vietnamese"], preload: false, weight: ["400", "700"] });
const garamond = EB_Garamond({ subsets: ["latin", "vietnamese"], preload: false, weight: ["400", "600", "800"] });
const oswald = Oswald({ subsets: ["latin", "vietnamese"], preload: false, weight: ["400", "700"] });
const barlowC = Barlow_Condensed({ subsets: ["latin", "vietnamese"], preload: false, weight: ["500", "800"] });
const cormorant = Cormorant_Garamond({ subsets: ["latin", "vietnamese"], preload: false, weight: ["500", "700"] });
const greatVibes = Great_Vibes({ subsets: ["latin", "vietnamese"], preload: false, weight: "400" });
const bungeeInline = Bungee_Inline({ subsets: ["latin", "vietnamese"], preload: false, weight: "400" });
const playpen = Playpen_Sans({ subsets: ["latin", "vietnamese"], preload: false, weight: ["400", "600"] });
const robotoMono = Roboto_Mono({ subsets: ["latin", "vietnamese"], preload: false, weight: ["400", "700"] });
const tiny5 = Tiny5({ subsets: ["latin", "vietnamese"], preload: false, weight: "400" });
const sairaC = Saira_Condensed({ subsets: ["latin", "vietnamese"], preload: false, weight: ["500", "700"] });
const anybody = Anybody({ subsets: ["latin", "vietnamese"], preload: false, weight: ["700", "800"] });
const spaceGrotesk = Space_Grotesk({ subsets: ["latin", "vietnamese"], preload: false, weight: ["500", "700"] });
const pinyon = Pinyon_Script({ subsets: ["latin", "vietnamese"], preload: false, weight: "400" });
const charm = Charm({ subsets: ["latin", "vietnamese"], preload: false, weight: ["700"] });
const alfaSlab = Alfa_Slab_One({ subsets: ["latin", "vietnamese"], preload: false, weight: "400" });
const geologica = Geologica({ subsets: ["latin", "vietnamese"], preload: false, weight: ["300", "800"] });

export const f = { vietnam, fraunces, dancing, spaceMono, patrick, baloo, bungee, vt323, jetbrains, pangolin, nunito, lexend, itim, mali, quicksand, anton, playfair, inter, chakra, manrope, tiltNeon, unbounded, oldStandard, yeseva, chivoMono, garamond, oswald, barlowC, cormorant, greatVibes, bungeeInline, playpen, robotoMono, tiny5, sairaC, anybody, spaceGrotesk, pinyon, charm, alfaSlab, geologica };
