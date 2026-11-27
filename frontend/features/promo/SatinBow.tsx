import { useId } from "react";
import { PROMO_COLORS as C } from "./colors";

/**
 * Nœud en satin (SVG inline, pas d'emoji : rendu identique sur tous les
 * systèmes). Deux boucles repliées vers le nœud central, deux pans tombants
 * coupés en V. Décoratif : aria-hidden, aucun clic intercepté.
 *
 * Repère : nœud central en (0, 0) ; viewBox de BOW_VIEWBOX.width ×
 * BOW_VIEWBOX.height unités. `width` en px ; la hauteur suit.
 *
 * Animations (globals.css, seulement si prefers-reduced-motion le permet) :
 * apparition (échelle 0,8 → 1, 400 ms) sur le conteneur `.wl-bow-pop`,
 * léger balancement des pans (`.wl-bow-tail`, quelques secondes, puis arrêt).
 */

export const BOW_VIEWBOX = { x: -52, y: -33, width: 104, height: 84 } as const;

/** Position du centre du nœud dans l'élément, en px, pour une largeur donnée. */
export function bowKnotOffset(width: number): { x: number; y: number } {
  const scale = width / BOW_VIEWBOX.width;
  return { x: -BOW_VIEWBOX.x * scale, y: -BOW_VIEWBOX.y * scale };
}

export function bowHeight(width: number): number {
  return (width * BOW_VIEWBOX.height) / BOW_VIEWBOX.width;
}

const LEFT_LOOP = "M-4 -3 C-10 -18 -26 -32 -40 -28 C-52 -25 -55 -8 -46 1 C-38 9 -19 9 -4 4 Z";
const RIGHT_LOOP = "M4 -3 C10 -18 26 -32 40 -28 C52 -25 55 -8 46 1 C38 9 19 9 4 4 Z";
/** Intérieur visible de chaque boucle (pli sombre qui rentre vers le nœud). */
const LEFT_FOLD = "M-5 -1 C-12 -13 -26 -22 -36 -19 C-43 -17 -45 -9 -40 -4 C-33 2 -18 3 -5 2 Z";
const RIGHT_FOLD = "M5 -1 C12 -13 26 -22 36 -19 C43 -17 45 -9 40 -4 C33 2 18 3 5 2 Z";
/** Lèvre avant de chaque boucle, qui revient vers le nœud sous le pli. */
const LEFT_LIP = "M-4 4 C-17 8 -34 8 -44 0 C-35 3 -20 2 -5 1 Z";
const RIGHT_LIP = "M4 4 C17 8 34 8 44 0 C35 3 20 2 5 1 Z";
/** Reflet le long du haut de chaque boucle. */
const LEFT_SHEEN = "M-8 -11 C-15 -21 -28 -29 -39 -26 C-46 -24 -49 -18 -49 -13 C-45 -20 -36 -23 -26 -20 C-18 -18 -12 -14 -8 -11 Z";
const RIGHT_SHEEN = "M8 -11 C15 -21 28 -29 39 -26 C46 -24 49 -18 49 -13 C45 -20 36 -23 26 -20 C18 -18 12 -14 8 -11 Z";
/** Pans : bord extérieur, coupe en V (pointe vers le haut), bord intérieur. */
const LEFT_TAIL = "M-4 3 C-10 15 -18 27 -29 39 L-19.5 38.5 L-12 48.5 C-6 34 -1 20 5 5 Z";
const RIGHT_TAIL = "M4 3 C10 15 17 26 27 37 L17.5 37 L11.5 47 C6 33 1 19 -5 5 Z";
/** Pli du pan (bande plus sombre le long du bord intérieur). */
const LEFT_TAIL_FOLD = "M5 5 C-1 20 -6 34 -12 48.5 L-14.8 44 C-9.5 31.5 -4.5 19 0.5 6 Z";
const RIGHT_TAIL_FOLD = "M-5 5 C1 19 6 33 11.5 47 L14 42.5 C9 30.5 4.5 18.5 -0.5 6 Z";

type Props = {
  /** Largeur en px (hauteur proportionnelle). */
  width: number;
  className?: string;
};

export function SatinBow({ width, className }: Props) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const id = (name: string) => `wl-bow-${uid}-${name}`;
  const url = (name: string) => `url(#${id(name)})`;
  const edge = {
    stroke: C.gold,
    strokeWidth: width >= 44 ? 1 : 0.75,
    strokeLinejoin: "round" as const,
    vectorEffect: "non-scaling-stroke" as const,
  };

  return (
    <svg
      aria-hidden="true"
      focusable="false"
      width={width}
      height={bowHeight(width)}
      viewBox={`${BOW_VIEWBOX.x} ${BOW_VIEWBOX.y} ${BOW_VIEWBOX.width} ${BOW_VIEWBOX.height}`}
      className={`wl-bow-shadow pointer-events-none block overflow-visible ${className ?? ""}`}
    >
      <defs>
        {/* Satin des boucles : clair à l'extérieur, sombre vers le nœud. */}
        <linearGradient id={id("loop-l")} gradientUnits="userSpaceOnUse" x1="-46" y1="-30" x2="-6" y2="7">
          <stop offset="0" stopColor={C.redLight} />
          <stop offset="0.5" stopColor={C.red} />
          <stop offset="1" stopColor={C.redDark} />
        </linearGradient>
        <linearGradient id={id("loop-r")} gradientUnits="userSpaceOnUse" x1="46" y1="-30" x2="6" y2="7">
          <stop offset="0" stopColor={C.redLight} />
          <stop offset="0.5" stopColor={C.red} />
          <stop offset="1" stopColor={C.redDark} />
        </linearGradient>
        <linearGradient id={id("fold-l")} gradientUnits="userSpaceOnUse" x1="-5" y1="0" x2="-40" y2="-12">
          <stop offset="0" stopColor={C.redDeep} />
          <stop offset="0.7" stopColor={C.redDark} />
          <stop offset="1" stopColor={C.red} />
        </linearGradient>
        <linearGradient id={id("fold-r")} gradientUnits="userSpaceOnUse" x1="5" y1="0" x2="40" y2="-12">
          <stop offset="0" stopColor={C.redDeep} />
          <stop offset="0.7" stopColor={C.redDark} />
          <stop offset="1" stopColor={C.red} />
        </linearGradient>
        <linearGradient id={id("lip")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={C.red} />
          <stop offset="1" stopColor={C.redDark} />
        </linearGradient>
        <linearGradient id={id("sheen")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={C.sheen} stopOpacity="0.6" />
          <stop offset="1" stopColor={C.sheen} stopOpacity="0" />
        </linearGradient>
        {/* Pans : reflet satiné en travers, ombre du nœud en haut. */}
        <linearGradient id={id("tail")} x1="0" y1="0.2" x2="1" y2="0.55">
          <stop offset="0" stopColor={C.redDark} />
          <stop offset="0.45" stopColor={C.redLight} />
          <stop offset="0.7" stopColor={C.red} />
          <stop offset="1" stopColor={C.redDark} />
        </linearGradient>
        <linearGradient id={id("tail-shade")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={C.redDeep} stopOpacity="0.85" />
          <stop offset="0.35" stopColor={C.redDeep} stopOpacity="0" />
        </linearGradient>
        <linearGradient id={id("knot")} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={C.redDark} />
          <stop offset="0.45" stopColor={C.redLight} />
          <stop offset="1" stopColor={C.redDark} />
        </linearGradient>
      </defs>

      {/* Pans (derrière les boucles). */}
      <g className="wl-bow-tail wl-bow-tail-l">
        <path d={LEFT_TAIL} fill={url("tail")} {...edge} />
        <path d={LEFT_TAIL} fill={url("tail-shade")} />
        <path d={LEFT_TAIL_FOLD} fill={C.redDeep} fillOpacity="0.35" />
      </g>
      <g className="wl-bow-tail wl-bow-tail-r">
        <path d={RIGHT_TAIL} fill={url("tail")} {...edge} />
        <path d={RIGHT_TAIL} fill={url("tail-shade")} />
        <path d={RIGHT_TAIL_FOLD} fill={C.redDeep} fillOpacity="0.35" />
      </g>

      {/* Boucles : satin, pli intérieur, lèvre avant, reflet, liseré doré. */}
      <path d={LEFT_LOOP} fill={url("loop-l")} />
      <path d={LEFT_FOLD} fill={url("fold-l")} />
      <path d={LEFT_LIP} fill={url("lip")} />
      <path d={LEFT_SHEEN} fill={url("sheen")} />
      <path d={LEFT_LOOP} fill="none" {...edge} />

      <path d={RIGHT_LOOP} fill={url("loop-r")} />
      <path d={RIGHT_FOLD} fill={url("fold-r")} />
      <path d={RIGHT_LIP} fill={url("lip")} />
      <path d={RIGHT_SHEEN} fill={url("sheen")} />
      <path d={RIGHT_LOOP} fill="none" {...edge} />

      {/* Nœud central. */}
      <rect x="-7.5" y="-8.5" width="15" height="16" rx="5.5" fill={url("knot")} {...edge} />
      <path d="M-3.5 -6 C-2 -2 -2 2 -3.5 5.5" fill="none" stroke={C.redDeep} strokeOpacity="0.45" strokeWidth="1.2" />
      <path d="M3 -5.5 C1.8 -1.5 1.8 2 3 5" fill="none" stroke={C.redDeep} strokeOpacity="0.35" strokeWidth="1" />
      <ellipse cx="-0.5" cy="-5" rx="3.6" ry="1.4" fill={C.sheen} fillOpacity="0.3" />
    </svg>
  );
}
