"use client";

import { paymentLive } from "@/config/site";
import { useBimPromotion } from "@/features/payments/useBimPackPrices";
import {
  formatOfferEndShort,
  formatPromotionPercent,
  promotionScreenReaderText,
  type BimPromoState,
} from "@/lib/payments/bim-promo";
import { formatOfferEnd } from "@/lib/payments/format";
import { formatCountdown } from "@/lib/payments/tarifs";
import { useNow } from "@/features/payments/useBimPackPrices";
import { PROMO_COLORS } from "./colors";
import { GiftWrap } from "./GiftWrap";

/*
 * Visuels Black Friday de BIM Foundations. Chaque placement = une vue pure
 * (testée : promotion active / inactive / terminée) + un composant relié au
 * magasin de prix partagé. Rien n'est affiché si paymentLive est false ou si
 * la promotion n'est pas en cours ; tout disparaît à la fin, sans build.
 */

/** Paiement en ligne fermé : aucune promotion affichée (elle ne serait pas achetable). */
export function gatePromotion(promo: BimPromoState, live: boolean): BimPromoState {
  return live ? promo : { kind: "none" };
}

function useVisiblePromotion(): BimPromoState {
  return gatePromotion(useBimPromotion(), paymentLive);
}

// ---------------------------------------------------------------------------
// Carte formation (catalogue) : coin « md »
// ---------------------------------------------------------------------------

export function BimPromoCornerView({ promo }: { promo: BimPromoState }) {
  if (promo.kind !== "active") return null;
  return (
    <GiftWrap
      size="md"
      percentLabel={formatPromotionPercent(promo.promotion)}
      srText={promotionScreenReaderText(promo.promotion)}
    />
  );
}

export function BimPromoCorner() {
  return <BimPromoCornerView promo={useVisiblePromotion()} />;
}

// ---------------------------------------------------------------------------
// Hero de la page formation : nœud « sm » sur le bouton + note dessous
// ---------------------------------------------------------------------------

export function HeroPromoBowView({ promo }: { promo: BimPromoState }) {
  if (promo.kind !== "active") return null;
  // Texte réel : la note sous les boutons (HeroPromoNote).
  return <GiftWrap size="sm" percentLabel={formatPromotionPercent(promo.promotion)} />;
}

export function HeroPromoBow() {
  return <HeroPromoBowView promo={useVisiblePromotion()} />;
}

/** « Black Friday : −25 % jusqu'au lundi 30/11 à 23h59 ». */
export function heroPromoNoteText(promo: Extract<BimPromoState, { kind: "active" }>): string {
  const end = formatOfferEndShort(promo.promotion.ends_at);
  return `${promo.promotion.label} : ${formatPromotionPercent(promo.promotion)}${end ? ` jusqu'au ${end}` : ""}`;
}

export function HeroPromoNoteView({ promo }: { promo: BimPromoState }) {
  // Hauteur réservée en permanence (min-h-8) : pas de décalage à l'arrivée des données.
  return (
    <div className="mt-4 flex min-h-8 items-center justify-center">
      {promo.kind === "active" ? (
        <p className="rounded-full bg-black/80 px-3.5 py-1 text-sm font-medium text-white">
          {heroPromoNoteText(promo)}
        </p>
      ) : null}
    </div>
  );
}

export function HeroPromoNote() {
  return <HeroPromoNoteView promo={useVisiblePromotion()} />;
}

// ---------------------------------------------------------------------------
// Page tarifs : bandeau rouge en haut de page
// ---------------------------------------------------------------------------

export function TarifsPromoBannerView({ promo, now }: { promo: BimPromoState; now: number }) {
  const active = promo.kind === "active" ? promo : null;
  const end = active ? formatOfferEnd(active.promotion.ends_at) : null;
  const countdown = active ? formatCountdown(active.promotion.ends_at, now) : null;
  // Emplacement réservé (même hauteur avec ou sans promotion) : aucun décalage.
  return (
    <div className="min-h-20 bg-wl-gray-light sm:min-h-14">
      {active ? (
        <div
          role="region"
          aria-label={`Promotion ${active.promotion.label}`}
          className="flex min-h-20 items-center justify-center px-4 py-2 text-center text-white sm:min-h-14"
          style={{ backgroundColor: PROMO_COLORS.red }}
        >
          <p className="text-sm leading-5 sm:text-base">
            <strong className="font-bold">
              {active.promotion.label} : {formatPromotionPercent(active.promotion)} sur la certification BIM
              Foundations – Professional
            </strong>
            {end ? (
              <>
                <span aria-hidden="true" className="mx-2 hidden sm:inline">
                  ·
                </span>
                <span className="block sm:inline">jusqu&apos;au {end}</span>
              </>
            ) : null}
            {countdown ? (
              <span className="hidden lg:inline">
                <span aria-hidden="true" className="mx-2">
                  ·
                </span>
                se termine dans {countdown}
              </span>
            ) : null}
          </p>
        </div>
      ) : null}
    </div>
  );
}

export function TarifsPromoBanner() {
  const promo = useVisiblePromotion();
  const now = useNow(promo.kind === "active");
  return <TarifsPromoBannerView promo={promo} now={now} />;
}
