import rat from "./img/rat.webp";
import ratGlow from "./img/rat-glow.webp";
import bat from "./img/bat.webp";
import batGlow from "./img/bat-glow.webp";
import slime from "./img/slime.webp";
import slimeGlow from "./img/slime-glow.webp";
import skeleton from "./img/skeleton.webp";
import skeletonGlow from "./img/skeleton-glow.webp";
import ratking from "./img/ratking.webp";
import ratkingGlow from "./img/ratking-glow.webp";
import ooze from "./img/ooze.webp";
import oozeGlow from "./img/ooze-glow.webp";
import bonelord from "./img/bonelord.webp";
import bonelordGlow from "./img/bonelord-glow.webp";
import mimic from "./img/mimic.webp";
import mimicGlow from "./img/mimic-glow.webp";
import wick from "./img/wick.webp";
import wickGlow from "./img/wick-glow.webp";
import angler from "./img/angler.webp";
import anglerGlow from "./img/angler-glow.webp";
import toad from "./img/toad.webp";
import toadGlow from "./img/toad-glow.webp";
import hound from "./img/hound.webp";
import houndGlow from "./img/hound-glow.webp";
import crow from "./img/crow.webp";
import crowGlow from "./img/crow-glow.webp";

/** Each monster's 16 poses, and the light its eyes and candles throw. */
export const SHEET: Record<string, string> = {
  rat,
  bat,
  slime,
  skeleton,
  mimic,
  wick,
  angler,
  toad,
  hound,
  crow,
  "rat-boss": ratking,
  "slime-boss": ooze,
  "skeleton-boss": bonelord,
};

export const GLOW: Record<string, string> = {
  rat: ratGlow,
  bat: batGlow,
  slime: slimeGlow,
  skeleton: skeletonGlow,
  mimic: mimicGlow,
  wick: wickGlow,
  angler: anglerGlow,
  toad: toadGlow,
  hound: houndGlow,
  crow: crowGlow,
  "rat-boss": ratkingGlow,
  "slime-boss": oozeGlow,
  "skeleton-boss": bonelordGlow,
};
