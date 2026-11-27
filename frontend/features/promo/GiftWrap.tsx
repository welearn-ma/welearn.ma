import { useId } from "react";

/**
 * Visuel « paquet cadeau » Black Friday (SVG + CSS), purement décoratif :
 * aria-hidden, aucun clic intercepté (pointer-events: none). L'information
 * de promotion doit exister en texte réel à côté (srText, ou texte visible
 * de l'élément).
 *
 *   lg : coin des cartes tarifs, ruban + « Black Friday −25 % » (tagLabel)
 *   md : coin d'une carte formation, ruban + « −25 % »
 *   sm : bouton, petit nœud épinglé au coin supérieur droit + mini « −25 % »
 *
 * Le parent doit être `relative`. lg / md sont découpés dans leur propre
 * boîte (coin arrondi), sans overflow sur le parent : rien ne déborde de
 * l'élément. Animations (apparition du nœud, reflet doré) seulement si
 * prefers-reduced-motion le permet (classes wl-gift-* de globals.css).
 */

const BLACK = "#111111";
const GOLD = "#C9A24A";
/** Texte or plus clair : contraste AA sur le satin noir (≥ 7:1). */
const GOLD_TEXT = "#E8CB78";

type CornerSize = "md" | "lg";

const CORNER: Record<CornerSize, { box: number; reach: number; band: number; bow: number; font: number }> = {
  // box : côté du coin (px) ; reach : longueur sur les bords ; band : épaisseur.
  lg: { box: 156, reach: 122, band: 28, bow: 1, font: 9.5 },
  md: { box: 112, reach: 88, band: 24, bow: 0.85, font: 11 },
};

export type GiftWrapProps = {
  size: "sm" | "md" | "lg";
  /** « −25 % » (formatPromotionPercent). */
  percentLabel: string;
  /** lg : « Black Friday » (libellé de la promotion). */
  promotionLabel?: string;
  /** lg : coin un peu plus grand (offre principale). */
  emphasis?: boolean;
  /** Rayon du coin découpé (px), égal à celui de l'élément enveloppé. */
  radius?: number;
  /** Texte réel pour les lecteurs d'écran ; null si l'élément l'affiche déjà. */
  srText?: string | null;
};

function Bow({ scale }: { scale: number }) {
  return (
    <g transform={`scale(${scale})`}>
      <g className="wl-gift-bow">
        {/* Pans */}
        <path d="M-2 2 L-10 19 L-5.5 16.5 L-3.5 21 L2 4 Z" fill={BLACK} stroke={GOLD} strokeWidth="1.1" strokeLinejoin="round" />
        <path d="M2 2 L9 18 L4.5 15.8 L2.5 20 L-1.5 4 Z" fill={BLACK} stroke={GOLD} strokeWidth="1.1" strokeLinejoin="round" />
        {/* Boucles */}
        <path d="M0 0 C-5 -11 -19 -14 -18.5 -3 C-18 5 -7 5.5 0 0 Z" fill={BLACK} stroke={GOLD} strokeWidth="1.3" strokeLinejoin="round" />
        <path d="M0 0 C5 -11 19 -14 18.5 -3 C18 5 7 5.5 0 0 Z" fill={BLACK} stroke={GOLD} strokeWidth="1.3" strokeLinejoin="round" />
        <path d="M-3 -2.5 C-7 -7 -13 -8.5 -14.5 -4" fill="none" stroke={GOLD} strokeOpacity="0.55" strokeWidth="0.9" />
        <path d="M3 -2.5 C7 -7 13 -8.5 14.5 -4" fill="none" stroke={GOLD} strokeOpacity="0.55" strokeWidth="0.9" />
        {/* Nœud */}
        <rect x="-4.2" y="-4" width="8.4" height="8" rx="2.4" fill={GOLD} />
        <rect x="-2.4" y="-2.4" width="4.8" height="4.8" rx="1.4" fill={BLACK} fillOpacity="0.35" />
      </g>
    </g>
  );
}

function Corner({
  size,
  percentLabel,
  promotionLabel,
  emphasis,
  radius,
}: Required<Pick<GiftWrapProps, "percentLabel">> & {
  size: CornerSize;
  promotionLabel?: string;
  emphasis: boolean;
  radius: number;
}) {
  const gradientId = useId();
  const base = CORNER[size];
  const k = emphasis ? 1.12 : 1;
  const S = Math.round(base.box * k);
  const a = base.reach * k;
  const T = base.band * k;

  // Ruban : bande entre les droites x − y = c1 et x − y = c2 (45°), qui coupe
  // le bord haut en x = S − a et le bord droit en y = a.
  const c = S - a;
  const d = T / Math.SQRT2;
  const c1 = c - d;
  const c2 = c + d;
  const k2 = 40; // prolongement hors de la boîte (découpé)
  const band = `${c2 - k2},${-k2} ${S + k2},${S - c2 + k2} ${S + k2},${S - c1 + k2} ${c1 - k2},${-k2}`;

  // Repères le long de l'axe du ruban, du bord haut (0) au bord droit (1).
  const along = (t: number) => ({ x: c + t * a, y: t * a });
  // Nœud là où le ruban rejoint le bord droit (loin du titre), texte depuis le bord haut.
  const bow = along(size === "lg" ? 0.86 : 0.76);
  const tag = along(size === "lg" ? 0.41 : 0.42);
  const mid = along(0.5);
  const n = { x: Math.SQRT1_2, y: -Math.SQRT1_2 }; // normale (vers le coin)
  const tagText = size === "lg" && promotionLabel ? `${promotionLabel} ${percentLabel}` : percentLabel;

  return (
    <span
      className="pointer-events-none absolute right-0 top-0 z-10 block overflow-hidden"
      style={{ width: S, height: S, borderTopRightRadius: radius }}
    >
      <svg width={S} height={S} viewBox={`0 0 ${S} ${S}`} className="block overflow-visible">
        <defs>
          <linearGradient
            id={gradientId}
            gradientUnits="userSpaceOnUse"
            x1={mid.x - (n.x * T) / 2}
            y1={mid.y - (n.y * T) / 2}
            x2={mid.x + (n.x * T) / 2}
            y2={mid.y + (n.y * T) / 2}
          >
            <stop offset="0" stopColor="#050505" />
            <stop offset="0.42" stopColor="#262626" />
            <stop offset="0.58" stopColor="#161616" />
            <stop offset="1" stopColor="#050505" />
          </linearGradient>
        </defs>
        <g className="wl-gift-shadow">
          <polygon points={band} fill={`url(#${gradientId})`} />
          <line x1={c1 - k2} y1={-k2} x2={S + k2} y2={S - c1 + k2} stroke={GOLD} strokeWidth="1.4" />
          <line x1={c2 - k2} y1={-k2} x2={S + k2} y2={S - c2 + k2} stroke={GOLD} strokeWidth="1.4" />
          {/* Reflet sur le liseré doré (animation douce, coupée si mouvement réduit). */}
          <line
            className="wl-gift-shimmer"
            x1={c2 - k2}
            y1={-k2}
            x2={S + k2}
            y2={S - c2 + k2}
            stroke="#F7E7B0"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeDasharray="16 260"
          />
          <text
            x={tag.x}
            y={tag.y}
            transform={`rotate(45 ${tag.x} ${tag.y})`}
            textAnchor="middle"
            dominantBaseline="central"
            fill={GOLD_TEXT}
            fontSize={base.font * k}
            fontWeight="700"
            letterSpacing="0.06em"
            style={{ fontFamily: "inherit", textTransform: size === "lg" ? "uppercase" : undefined }}
          >
            {tagText}
          </text>
        </g>
        <g className="wl-gift-shadow" transform={`translate(${bow.x} ${bow.y})`}>
          <Bow scale={base.bow * k} />
        </g>
      </svg>
    </span>
  );
}

function ButtonBow({ percentLabel }: { percentLabel: string }) {
  return (
    <span className="pointer-events-none absolute -right-3 -top-3.5 z-10 flex items-start">
      <svg width="34" height="30" viewBox="-17 -15 34 30" className="wl-gift-shadow block overflow-visible">
        <Bow scale={0.72} />
      </svg>
      <span
        className="-ml-2 mt-3 rounded-full border px-1.5 py-px text-[10px] font-bold leading-4 whitespace-nowrap"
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
