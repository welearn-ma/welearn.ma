"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { BIM_FOUNDATIONS_PACKS } from "@/data/payment";
import { formatOfferEnd, formatPromotionBadge } from "@/lib/payments/format";
import { displayedPromotion, tarifsPath } from "@/lib/payments/tarifs";
import { useBimPackPrices, type BimPackPrices, type PackPriceState } from "./useBimPackPrices";

function runningPromotion(state: PackPriceState) {
  return state.kind === "ready" ? displayedPromotion(state.price) : null;
}

/**
 * Accroche « Tarifs » de la page « Certification BIM Foundations –
 * Professional » (remplace l'ancien bloc à deux cartes, désormais sur la
 * page tarifs). Affichée UNIQUEMENT si paymentLive === true (décision dans
 * app/formations/[slug]/page.tsx). Aucun montant : la promotion éventuelle
 * est lue à l'exécution, sa ligne a une hauteur réservée (pas de décalage).
 */
export function BimTarifsTeaser() {
  return <BimTarifsTeaserView prices={useBimPackPrices()} />;
}

/** Vue pure (testée) : promotion lue dans les prix des deux packs. */
export function BimTarifsTeaserView({ prices }: { prices: BimPackPrices }) {
  const { pro, student, pageSlug } = BIM_FOUNDATIONS_PACKS;
  const promotion = runningPromotion(prices.pro) ?? runningPromotion(prices.student);
  const offerEnd = promotion ? formatOfferEnd(promotion.ends_at) : null;

  return (
    // Suit la section Témoignages (même fond, py-20) : padding haut réduit.
    <section id="tarifs" className="bg-wl-gray-light pt-2 pb-16">
      <div className="mx-auto max-w-4xl px-6">
        <div className="flex flex-col gap-5 rounded-2xl border border-wl-border bg-white p-6 shadow-[0_20px_60px_-40px_rgba(13,61,110,0.55)] sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-2xl font-bold text-wl-text">Tarifs</h2>
            <p className="mt-1 text-sm text-wl-text-secondary">
              {pro.shortLabel} et {student.shortLabel} (sur justificatif), paiement en ligne.
            </p>
            <div className="mt-2 flex min-h-7 flex-wrap items-center gap-2 text-xs text-wl-text-secondary">
              {promotion ? (
                <>
                  <span className="rounded-full border border-wl-orange bg-wl-orange-tint px-2.5 py-1 font-semibold text-wl-text">
                    {formatPromotionBadge(promotion)}
                  </span>
                  {offerEnd ? <span>Offre valable jusqu&apos;au {offerEnd}</span> : null}
                </>
              ) : null}
            </div>
          </div>
          <Link
            href={tarifsPath(pageSlug)}
            className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-md bg-wl-blue px-5 text-sm font-semibold text-white transition-colors hover:bg-wl-blue-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-wl-blue focus-visible:ring-offset-2"
          >
            Voir les tarifs
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}
