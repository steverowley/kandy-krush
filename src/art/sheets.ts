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

/** Each monster's 16 poses, and the light its eyes and candles throw. */
export const SHEET: Record<string, string> = {
  rat,
  bat,
  slime,
  skeleton,
  "rat-boss": ratking,
  "slime-boss": ooze,
  "skeleton-boss": bonelord,
};

export const GLOW: Record<string, string> = {
  rat: ratGlow,
  bat: batGlow,
  slime: slimeGlow,
  skeleton: skeletonGlow,
  "rat-boss": ratkingGlow,
  "slime-boss": oozeGlow,
  "skeleton-boss": bonelordGlow,
};
