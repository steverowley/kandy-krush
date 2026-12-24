import type { ComponentChildren } from "preact";
import type { SkillId } from "../game/fight";
import "./HeroFx.css";

/**
 * The hero's abilities, each with its own prop and motion. Active skills
 * are named after themselves; the rest are what a passive or a primed
 * blow looks like when it lands.
 */
export type HeroFxKind =
  | "bash"
  | "riposte"
  | "backstab"
  | "stab"
  | "poison"
  | "firebomb"
  | "volatile"
  | "chop"
  | "fireball"
  | "smoke";

/** Milliseconds until each one lands. Damage and the flinch wait for it. */
export const LANDS: Record<HeroFxKind, number> = {
  bash: 360,
  riposte: 170,
  backstab: 260,
  stab: 60,
  poison: 120,
  firebomb: 430,
  volatile: 40,
  chop: 70,
  fireball: 380,
  smoke: 200,
};

/** How long each stays on screen. */
export const FX_MS = 1300;

/** What firing an active skill shows. Mend glows on the hero's own bar. */
export const CAST_FX: Partial<Record<SkillId, HeroFxKind>> = {
  bash: "bash",
  backstab: "backstab",
  firebomb: "firebomb",
  fireball: "fireball",
  smoke: "smoke",
};

export type HeroAct = { id: number; kind: HeroFxKind };

const INK = "#1a1a1a";

const Shield = () => (
  <>
    <path
      d="M50 4C66 12 78 14 92 14 92 56 78 82 50 98 22 82 8 56 8 14 22 14 34 12 50 4Z"
      fill="var(--shield)"
    />
    <path
      d="M50 17C62 23 70 25 80 25 79 55 69 74 50 86 31 74 21 55 20 25 30 25 38 23 50 17Z"
      fill="var(--cream)"
    />
    <path
      d="M30 42 50 60 70 42"
      fill="none"
      stroke={INK}
      stroke-width="8"
      stroke-linecap="round"
    />
  </>
);

const Dagger = () => (
  <>
    <path d="M50 2 61 20 58 62H42L39 20Z" fill="var(--cream)" />
    <path d="M28 60H72V71H28Z" fill="var(--coin)" />
    <path d="M44 71H56V90H44Z" fill="var(--red)" />
    <circle cx="50" cy="93" r="6" fill="var(--coin)" />
  </>
);

const Axe = () => (
  <>
    <path d="M46 8H55V98H46Z" fill="#6b4a36" />
    <path d="M54 12C70 4 88 10 95 28 88 48 70 54 54 46Z" fill="var(--cream)" />
    <path d="M47 16C34 12 24 18 20 29 25 40 35 45 47 41Z" fill="var(--red)" />
  </>
);

const Flask = () => (
  <>
    <path
      d="M41 6H59V32C76 40 86 54 84 70 82 88 68 96 50 96 32 96 18 88 16 70 14 54 24 40 41 32Z"
      fill="var(--cream)"
    />
    <path
      d="M23 62C36 54 44 70 56 62 66 56 72 58 77 62 80 80 66 89 50 89 34 89 20 80 23 62Z"
      fill="var(--potion)"
    />
    <path d="M37 2H63V14H37Z" fill="var(--red)" />
  </>
);

const Flame = ({ hot, pale }: { hot: string; pale: string }) => (
  <>
    <path
      d="M50 2C74 26 92 44 86 68 81 90 64 98 50 98 34 98 18 90 14 68 11 50 25 44 29 25 37 31 42 38 43 45 50 34 53 20 50 2Z"
      fill={hot}
    />
    <path
      d="M51 44C63 58 69 67 65 79 62 88 55 91 50 91 42 91 34 86 33 77 32 67 41 64 42 56 48 60 51 54 51 44Z"
      fill={pale}
    />
  </>
);

const Star = ({ fill }: { fill: string }) => (
  <path
    d="M50 0 60 28 84 12 74 38 100 50 74 60 86 88 60 74 50 100 40 74 14 88 26 60 0 50 26 38 16 12 40 28Z"
    fill={fill}
  />
);

/** One moving prop: a cut-out with the characters' thick ink outline. */
const Prop = ({
  name,
  children,
}: {
  name: string;
  children: ComponentChildren;
}) => (
  <div class={`fxp fxp--${name}`}>
    <svg
      viewBox="0 0 100 100"
      stroke={INK}
      stroke-width="4"
      stroke-linejoin="round"
    >
      {children}
    </svg>
  </div>
);

const many = (n: number, name: string, draw: () => ComponentChildren) =>
  Array.from({ length: n }, (_, i) => (
    <Prop key={i} name={`${name} fxp--n${i}`}>
      {draw()}
    </Prop>
  ));

const SCENES: Record<HeroFxKind, () => ComponentChildren> = {
  // Knight: a shield as big as the monster, driven up into its face.
  bash: () => (
    <>
      <i class="fxp fxp--ring" />
      <Prop name="burst">
        <Star fill="var(--cream)" />
      </Prop>
      <Prop name="shield">
        <Shield />
      </Prop>
    </>
  ),
  // Knight: the blow rings off the shield, and the sword answers.
  riposte: () => (
    <>
      <Prop name="parry">
        <Shield />
      </Prop>
      <Prop name="thrust">
        <path d="M50 0 62 18V68H38V18Z" fill="var(--cream)" />
        <path d="M50 14V62" fill="none" />
        <path d="M22 66H78V77H22Z" fill="var(--shield)" />
        <path d="M43 77H57V98H43Z" fill="var(--red)" />
      </Prop>
      <Prop name="glint">
        <Star fill="#9be8e8" />
      </Prop>
    </>
  ),
  // Rogue: the lights go out, and a dagger waits behind it.
  backstab: () => (
    <>
      <i class="fxp fxp--dusk" />
      <Prop name="lurk">
        <Dagger />
      </Prop>
      <Prop name="wink">
        <Star fill="#ffd98a" />
      </Prop>
    </>
  ),
  // Rogue: the primed blow, three daggers from three sides.
  stab: () => (
    <>
      {many(3, "dagger", () => (
        <Dagger />
      ))}
      {many(4, "coin", () => (
        <circle cx="50" cy="50" r="42" fill="var(--coin)" />
      ))}
    </>
  ),
  // Rogue: a skull of green bubbles.
  poison: () => (
    <>
      <i class="fxp fxp--sick" />
      <Prop name="skull">
        <path
          d="M50 8C76 8 90 26 90 48 90 62 83 70 74 75V92H26V75C17 70 10 62 10 48 10 26 24 8 50 8Z"
          fill="#a6e07a"
        />
        <circle cx="34" cy="48" r="11" fill={INK} />
        <circle cx="66" cy="48" r="11" fill={INK} />
        <path d="M42 78V92M58 78V92" fill="none" />
      </Prop>
      {many(5, "bubble", () => (
        <circle cx="50" cy="50" r="40" fill="var(--potion)" />
      ))}
    </>
  ),
  // Alchemist: a flask lobbed end over end, then green-hearted fire.
  firebomb: () => (
    <>
      <Prop name="flask">
        <Flask />
      </Prop>
      {many(3, "blaze", () => (
        <Flame hot="var(--coin)" pale="#c9f0a4" />
      ))}
      {many(5, "shard", () => (
        <path d="M50 6 88 84 14 70Z" fill="var(--cream)" />
      ))}
    </>
  ),
  // Alchemist: every bomb goes off again in a different colour.
  volatile: () => (
    <>
      {["var(--potion)", "var(--wild)", "var(--coin)"].map((fill, i) => (
        <Prop key={fill} name={`fizz fxp--n${i}`}>
          <Star fill={fill} />
        </Prop>
      ))}
      {many(5, "bubble", () => (
        <circle cx="50" cy="50" r="40" fill="#c9f0a4" />
      ))}
    </>
  ),
  // Berserker: an axe, swung from the shoulder.
  chop: () => (
    <>
      <Prop name="axe">
        <Axe />
      </Prop>
      <Prop name="gash">
        <path d="M4 20Q56 40 96 90 40 66 4 20Z" fill="var(--red)" />
        <path d="M18 30Q56 46 84 78 44 60 18 30Z" fill="var(--cream)" />
      </Prop>
    </>
  ),
  fireball: () => (
    <>
      <Prop name="ball">
        <Flame hot="var(--red)" pale="#ffd98a" />
      </Prop>
      <i class="fxp fxp--ring fxp--fire" />
      {many(3, "blaze", () => (
        <Flame hot="var(--red)" pale="#ffd98a" />
      ))}
    </>
  ),
  smoke: () =>
    many(5, "puff", () => (
      <path
        d="M24 82C8 82 4 62 18 55 10 36 32 22 44 34 54 16 82 24 78 46 98 50 96 80 76 82Z"
        fill="#8d8579"
      />
    )),
};

/** Drawn over the monster. */
export function HeroFx({ acts }: { acts: HeroAct[] }) {
  return (
    <>
      {acts.map(({ id, kind }) => {
        const Scene = SCENES[kind];
        return (
          <div
            key={id}
            class={`hero-fx hero-fx--${kind}`}
            style={{ "--land": `${LANDS[kind]}ms` }}
            aria-hidden="true"
          >
            <i class="fxp fxp--flash" />
            <Scene />
          </div>
        );
      })}
    </>
  );
}

/** Bloodlust: what you took from it flies back to you. */
export function Drain({ ids }: { ids: number[] }) {
  return (
    <>
      {ids.map((id) => (
        <div key={id} class="drain" aria-hidden="true">
          {[0, 1, 2, 3, 4].map((i) => (
            <svg
              key={i}
              viewBox="0 0 100 100"
              class={`drain__drop drain__drop--${i}`}
            >
              <path
                d="M50 4C66 32 86 48 86 68 86 86 70 96 50 96 30 96 14 86 14 68 14 48 34 32 50 4Z"
                fill="var(--red)"
                stroke={INK}
                stroke-width="8"
              />
              <circle cx="38" cy="66" r="9" fill="var(--cream)" />
            </svg>
          ))}
        </div>
      ))}
    </>
  );
}
