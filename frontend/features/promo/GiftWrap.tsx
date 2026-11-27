import { useId } from "react";
import { PROMO_COLORS } from "./colors";
import { bowKnotOffset, SatinBow } from "./SatinBow";

/**
 * Visuel « paquet cadeau » de promotion (SVG + CSS), purement décoratif :
 * aria-hidden, aucun clic intercepté (pointer-events: none). L'information
 * de promotion doit exister en texte réel à côté (srText, ou texte visible
 * de l'élément).
 *
 *   lg : coin des cartes tarifs, ruban + « Black Friday −25 % » + nœud
 *        en satin (~64 px, ~72 px sur l'offre principale) posé là où le
 *        ruban rejoint le bord droit, en léger débord
 *   md : coin d'une carte formation, ruban + « −25 % » + nœud (~48 px),
 *        dans la carte (la carte du catalogue découpe son contenu)
 *   sm : bouton, nœud (~32 px) au coin supérieur droit + mini « −25 % »
 *
 * Le parent doit être `relative`. Le ruban est découpé dans sa propre boîte
 * (coin arrondi) ; le nœud est un élément à part, pour pouvoir déborder du
 * bord (lg). Animations (apparition du nœud, balancement des pans, reflet
 * doré) seulement si prefers-reduced-motion le permet (globals.css).
 */

const { black: BLACK, gold: GOLD, goldText: GOLD_TEXT } = PROMO_COLORS;

type CornerSize = "md" | "lg";

/**
 * Géométrie d'un coin (px). Le ruban va du bord haut (à `run` px du coin)
 * au bord droit (à `drop` px du coin) ; `run` = `drop` : 45°.
 */
type CornerGeometry = {
  run: number;
  drop: number;
  /** Épaisseur du ruban. */
  band: number;
  /** Texte (md : « −25 % » ; lg : 1re ligne, le libellé). */
  font: number;
  /** lg : 2e ligne, le pourcentage (texte sur deux lignes). */
  font2?: number;
  /** Largeur du nœud. */
  bow: number;
  /** Distance horizontale du centre du nœud au bord droit (sur l'axe du ruban). */
  bowInset: number;
};

export const CORNER_GEOMETRY: Record<CornerSize | "lgEmphasis", CornerGeometry> = {
  // Cartes tarifs : ruban plus vertical que 45°, texte sur deux lignes ;
  // vérifié de 320 à 1280 px : ni le titre, ni la pastille « Recommandé »,
  // ni le bloc prix ne sont touchés, et le nœud ne couvre pas le texte.
  lg: { run: 100, drop: 140, band: 32, font: 8.5, font2: 12, bow: 64, bowInset: 24 },
  lgEmphasis: { run: 108, drop: 160, band: 34, font: 9, font2: 13, bow: 72, bowInset: 26 },
  // Carte formation : ruban plus couché, nœud au-dessus du titre, dans la
  // carte (la carte du catalogue découpe son contenu).
  md: { run: 110, drop: 58, band: 24, font: 11, bow: 48, bowInset: 27 },
};

/** Points des boucles du nœud (unités SatinBow), pour l'emprise le long du ruban. */
const BOW_LOOP_POINTS: ReadonlyArray<[number, number]> = [
  [-52, -10], [-46, 1], [-45, -22], [-40, -28], [-26, -32], [-10, -18],
];

/**
 * Tracé d'un coin : ruban, texte centré dans la portion libre (entre le bord
 * haut et le nœud), nœud sur l'axe du ruban. Logique pure (testée).
 */
export function cornerLayout(g: CornerGeometry) {
  const width = g.run + g.band * 1.5;
  const height = g.drop + g.band * 1.5;
  const L = Math.hypot(g.run, g.drop);
  const u = { x: g.run / L, y: g.drop / L }; // le long du ruban
  const n = { x: g.drop / L, y: -g.run / L }; // normale, vers le coin
  const start = { x: width - g.run, y: 0 }; // axe du ruban au bord haut
  const at = (s: number, o = 0) => ({ x: start.x + s * u.x + o * n.x, y: start.y + s * u.y + o * n.y });

  // Bande : deux bords parallèles à l'axe, prolongés hors de la boîte (découpée).
  const ext = 60;
  const half = g.band / 2;
  const edges = [half, -half].map((o) => [at(-ext, o), at(L + ext, o)] as const);
  const polygon = [edges[0][0], edges[0][1], edges[1][1], edges[1][0]];

  // Nœud : à bowInset du bord droit, sur l'axe.
  const knotAlong = (g.run - g.bowInset) / u.x;
  const knot = at(knotAlong);
  const scale = g.bow / 104;
  const cover = Math.max(...BOW_LOOP_POINTS.map(([x, y]) => -(x * u.x + y * u.y))) * scale;

  // Texte : de juste sous le bord haut jusqu'à l'emprise du nœud. Deux
  // lignes : centres décalés de part et d'autre de l'axe (hauteur des capitales).
  const gap = 1.5;
  const lines = g.font2
    ? [-(0.72 * g.font2 + gap) / 2, (0.72 * g.font + gap) / 2]
    : [0];
  const textHalfHeight = g.font2 ? 0.36 * (g.font + g.font2) + gap / 2 : g.font * 0.6;
  const textStart = (2 + textHalfHeight * u.x) / u.y + 2;
  const textEnd = knotAlong - cover - 4;
  const text = at((textStart + textEnd) / 2);

  return {
    width,
    height,
    polygon,
    edges,
    angle: (Math.atan2(g.drop, g.run) * 180) / Math.PI,
    text,
    /** Décalage de chaque ligne de texte par rapport à l'axe (repère tourné). */
    lines,
    /** Longueur disponible pour le texte (px). */
    textRoom: textEnd - textStart,
    /** Centre du nœud depuis le coin haut-droit : (bord droit − inset, top). */
    knot: { inset: width - knot.x, top: knot.y },
    /** Pour le dégradé satiné en travers du ruban. */
    mid: at(L / 2),
    normal: n,
  };
}

export type GiftWrapProps = {
  size: "sm" | "md" | "lg";
  /** « −25 % » (formatPromotionPercent). */
  percentLabel: string;
  /** lg : « Black Friday » (libellé de la promotion). */
  promotionLabel?: string;
  /** lg : coin et nœud un peu plus grands (offre principale). */
  emphasis?: boolean;
  /** Rayon du coin découpé (px), égal à celui de l'élément enveloppé. */
  radius?: number;
  /** Texte réel pour les lecteurs d'écran ; null si l'élément l'affiche déjà. */
  srText?: string | null;
};

/** Nœud positionné dans le parent : centre du nœud en (parent.right − inset, top). */
function PlacedBow({ width, inset, top }: { width: number; inset: number; top: number }) {
  const knot = bowKnotOffset(width);
  return (
    <span
      className="wl-bow-pop pointer-events-none absolute z-20 block"
      data-bow=""
      style={{
        width,
        right: inset - (width - knot.x),
        top: top - knot.y,
        transformOrigin: `${knot.x}px ${knot.y}px`,
      }}
    >
      <SatinBow width={width} />
    </span>
  );
}

const pts = (points: ReadonlyArray<{ x: number; y: number }>) =>
  points.map((p) => `${p.x.toFixed(2)},${p.y.toFixed(2)}`).join(" ");

function Corner({
  size,
  percentLabel,
  promotionLabel,
  emphasis,
  radius,
}: {
  size: CornerSize;
  percentLabel: string;
  promotionLabel?: string;
  emphasis: boolean;
  radius: number;
}) {
  const gradientId = `wl-ribbon-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const g = CORNER_GEOMETRY[size === "lg" && emphasis ? "lgEmphasis" : size];
  const c = cornerLayout(g);
  const T = g.band;
  const [[e1a, e1b], [e2a, e2b]] = c.edges;

  return (
    <>
      <span
        className="pointer-events-none absolute right-0 top-0 z-10 block overflow-hidden"
        style={{ width: c.width, height: c.height, borderTopRightRadius: radius }}
      >
        <svg width={c.width} height={c.height} viewBox={`0 0 ${c.width} ${c.height}`} className="block overflow-visible">
          <defs>
            <linearGradient
              id={gradientId}
              gradientUnits="userSpaceOnUse"
              x1={c.mid.x - (c.normal.x * T) / 2}
              y1={c.mid.y - (c.normal.y * T) / 2}
              x2={c.mid.x + (c.normal.x * T) / 2}
              y2={c.mid.y + (c.normal.y * T) / 2}
            >
              <stop offset="0" stopColor="#050505" />
              <stop offset="0.42" stopColor="#262626" />
              <stop offset="0.58" stopColor="#161616" />
              <stop offset="1" stopColor="#050505" />
            </linearGradient>
          </defs>
          <g className="wl-gift-shadow">
            <polygon data-ribbon-band="" points={pts(c.polygon)} fill={`url(#${gradientId})`} />
            <line x1={e1a.x} y1={e1a.y} x2={e1b.x} y2={e1b.y} stroke={GOLD} strokeWidth="1.4" />
            <line x1={e2a.x} y1={e2a.y} x2={e2b.x} y2={e2b.y} stroke={GOLD} strokeWidth="1.4" />
            {/* Reflet sur le liseré doré (une fois, coupé si mouvement réduit). */}
            <line
              className="wl-gift-shimmer"
              x1={e1a.x}
              y1={e1a.y}
              x2={e1b.x}
              y2={e1b.y}
              stroke="#F7E7B0"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeDasharray="16 260"
            />
            <text
              data-ribbon-text=""
              x={c.text.x}
              y={c.text.y}
              transform={`rotate(${c.angle.toFixed(2)} ${c.text.x} ${c.text.y})`}
              textAnchor="middle"
              dominantBaseline="central"
              fill={GOLD_TEXT}
              fontSize={g.font}
              fontWeight="700"
              letterSpacing="0.06em"
              style={{ fontFamily: "inherit" }}
            >
              {size === "lg" && promotionLabel && g.font2 ? (
                <>
                  {/* « BLACK FRIDAY » puis « −25 % », centrés sur l'axe du ruban. */}
                  <tspan
                    x={c.text.x}
                    y={c.text.y + c.lines[0]}
                    dominantBaseline="central"
                    letterSpacing="0.1em"
                    style={{ textTransform: "uppercase" }}
                  >
                    {promotionLabel}
                  </tspan>
                  <tspan
                    x={c.text.x}
                    y={c.text.y + c.lines[1]}
                    dominantBaseline="central"
                    fontSize={g.font2}
                    fontWeight="800"
                    letterSpacing="0.02em"
                  >
                    {percentLabel}
                  </tspan>
                </>
              ) : (
                percentLabel
              )}
            </text>
          </g>
        </svg>
      </span>
      {/* Là où le ruban rejoint le bord droit : centre du nœud sur l'axe du ruban. */}
      <PlacedBow width={g.bow} inset={c.knot.inset} top={c.knot.top} />
    </>
  );
}

/** Bouton : nœud au coin supérieur droit, mini « −25 % » sur le bord. */
function ButtonBow({ percentLabel }: { percentLabel: string }) {
  return (
    <span className="pointer-events-none absolute -right-3 -top-3 z-10 flex items-start">
      <span className="wl-bow-pop block" style={{ transformOrigin: "16px 10px" }}>
        <SatinBow width={32} />
      </span>
      <span
        className="-ml-1.5 mt-2.5 rounded-full border px-1.5 py-px text-[10px] font-bold leading-4 whitespace-nowrap"
        style={{ backgroundColor: BLACK, borderColor: GOLD, color: GOLD_TEXT }}
      >
        {percentLabel}
      </span>
    </span>
  );
}

export function GiftWrap({
  size,
  percentLabel,
  promotionLabel,
  emphasis = false,
  radius = 16,
  srText = null,
}: GiftWrapProps) {
  return (
    <>
      {srText ? <span className="sr-only">{srText}</span> : null}
      <span aria-hidden="true" data-gift-wrap={size}>
        {size === "sm" ? (
          <ButtonBow percentLabel={percentLabel} />
        ) : (
          <Corner
            size={size}
            percentLabel={percentLabel}
            promotionLabel={promotionLabel}
            emphasis={emphasis}
            radius={radius}
          />
        )}
      </span>
    </>
  );
}
