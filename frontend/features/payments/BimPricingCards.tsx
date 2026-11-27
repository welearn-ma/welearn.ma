"use client";

import Link from "next/link";
import { Check, Clock, CreditCard, GraduationCap, type LucideIcon } from "lucide-react";
import {
  BIM_FOUNDATIONS_PACKS,
  BIM_FOUNDATIONS_TARIFS,
  checkoutPath,
  studentProofPath,
} from "@/data/payment";
import { formatOfferEnd, formatPromotionBadge } from "@/lib/payments/format";
import { displayedPromotion, formatCountdown, formatPackAmount } from "@/lib/payments/tarifs";
import { useBimPackPrices, useNow, type PackPriceState } from "./useBimPackPrices";

type Cta = { href: string; label: string; icon?: LucideIcon };

export type PricingCardProps = {
  id: string;
  title: string;
  audience: string;
  note?: string;
  price: PackPriceState;
  inclusions: readonly string[];
  primaryCta: Cta;
  secondaryCta?: Cta;
  /** Offre principale : ruban « Recommandé », bordure et bouton pleins. */
  featured?: boolean;
  /** Horloge du compte à rebours (ms). */
  now: number;
};

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-wl-blue focus-visible:ring-offset-2";

const ctaBase = `inline-flex h-11 w-full items-center justify-center gap-2 rounded-md px-4 text-sm font-semibold transition-colors ${focusRing}`;

function PromotionBadge({ label }: { label: string }) {
  return (
    <span className="shrink-0 rounded-full border border-wl-orange bg-wl-orange-tint px-2.5 py-1 text-xs font-semibold text-wl-text">
      {label}
    </span>
  );
}

/**
 * Bloc prix à hauteur FIXE (chargement, prix normal, prix promo, indisponible) :
 * aucun décalage de mise en page quand la réponse de l'API arrive.
 */
function PriceBlock({ price, now }: { price: PackPriceState; now: number }) {
  if (price.kind === "loading") {
    return (
      <div className="mt-5 min-h-[9.25rem]" aria-busy="true">
        <span className="sr-only">Chargement du tarif…</span>
        <div className="h-5 w-24 animate-pulse rounded bg-wl-gray-light" />
        <div className="mt-2 h-10 w-44 animate-pulse rounded bg-wl-gray-light" />
      </div>
    );
  }

  if (price.kind === "unavailable") {
    return (
      <div className="mt-5 flex min-h-[9.25rem] items-center">
        <p className="text-sm text-wl-text-secondary">
          Le tarif n&apos;a pas pu être chargé. Il s&apos;affiche sur la page de paiement.
        </p>
      </div>
    );
  }

  const promotion = displayedPromotion(price.price);
  const offerEnd = promotion ? formatOfferEnd(promotion.ends_at) : null;
  const countdown = promotion ? formatCountdown(promotion.ends_at, now) : null;

  return (
    <div className="mt-5 min-h-[9.25rem]">
      <p className="h-5 text-sm text-wl-text-secondary">
        {promotion ? (
          <>
            <span className="sr-only">Prix normal : </span>
            <s>{formatPackAmount(price.price.list)} TTC</s>
          </>
        ) : null}
      </p>
      <p className="mt-2 flex h-10 items-baseline gap-1.5">
        {promotion ? <span className="sr-only">Prix {promotion.label} : </span> : null}
        <span className="text-4xl font-bold tracking-tight text-wl-blue">
          {formatPackAmount(promotion ? price.price.amount : price.price.list)}
        </span>
        <span className="text-sm font-semibold text-wl-text-secondary">TTC</span>
      </p>
      {promotion ? (
        <div className="mt-3 space-y-1 text-xs leading-5 text-wl-text-secondary">
          {offerEnd ? <p>Offre valable jusqu&apos;au {offerEnd}</p> : null}
          {countdown ? (
            <p className="flex items-center gap-1 font-medium text-wl-text">
              <Clock className="h-3.5 w-3.5 shrink-0 text-wl-orange" aria-hidden="true" />
              Se termine dans {countdown}
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

export function PricingCard({
  id,
  title,
  audience,
  note,
  price,
  inclusions,
  primaryCta,
  secondaryCta,
  featured = false,
  now,
}: PricingCardProps) {
  const promotion = price.kind === "ready" ? displayedPromotion(price.price) : null;
  const PrimaryIcon = primaryCta.icon;

  return (
    <article
      aria-labelledby={`${id}-title`}
      className={`relative flex flex-col rounded-2xl bg-white p-6 sm:p-7 ${
        featured
          ? "border-2 border-wl-blue shadow-[0_24px_70px_-36px_rgba(13,61,110,0.65)]"
          : "border border-wl-border shadow-[0_20px_60px_-40px_rgba(13,61,110,0.55)]"
      }`}
    >
      {featured ? (
        <p className="absolute -top-3.5 left-6 rounded-full bg-wl-blue px-3 py-1 text-xs font-semibold uppercase tracking-wide text-white">
          Recommandé
        </p>
      ) : null}

      <div className="flex min-h-7 items-start justify-between gap-3">
        <h3 id={`${id}-title`} className="text-xl font-bold text-wl-text">
          {title}
        </h3>
        {promotion ? <PromotionBadge label={formatPromotionBadge(promotion)} /> : null}
      </div>
      <p className="mt-2 min-h-10 text-sm leading-5 text-wl-text-secondary">{audience}</p>

      <PriceBlock price={price} now={now} />

      {note ? (
        <p className="mb-4 rounded-lg bg-wl-blue-tint px-3 py-2 text-xs leading-5 text-wl-text">
          {note}
        </p>
      ) : null}

      <div className="space-y-3">
        <Link
          href={primaryCta.href}
          className={`${ctaBase} ${
            featured
              ? "bg-wl-blue text-white hover:bg-wl-blue-dark"
              : "border border-wl-blue bg-white text-wl-blue hover:bg-wl-blue-tint"
          }`}
        >
          {PrimaryIcon ? <PrimaryIcon className="h-4 w-4" aria-hidden="true" /> : null}
          {primaryCta.label}
        </Link>
        {secondaryCta ? (
          <Link
            href={secondaryCta.href}
            className={`block rounded text-center text-sm font-medium text-wl-blue underline underline-offset-2 hover:no-underline ${focusRing}`}
          >
            {secondaryCta.label}
          </Link>
        ) : null}
      </div>

      <div className="mt-6 border-t border-wl-border pt-5">
        <p className="text-sm font-semibold text-wl-text">Inclus</p>
        <ul className="mt-3 space-y-2.5">
          {inclusions.map((item) => (
            <li key={item} className="flex gap-2.5 text-sm leading-5 text-wl-text">
              <Check className="mt-0.5 h-4 w-4 shrink-0 text-wl-success" aria-hidden="true" />
              {item}
            </li>
          ))}
        </ul>
      </div>
    </article>
  );
}

/**
 * Les deux cartes de la page tarifs BIM Foundations. Prix : API (via
 * useBimPackPrices), jamais de montant codé en dur. Liens de paiement et de
 * justificatif : ceux du bloc Tarifs historique (checkoutPath / studentProofPath).
 */
export function BimPricingCardsView({
  prices,
  now,
}: {
  prices: { pro: PackPriceState; student: PackPriceState };
  now: number;
}) {
  const { pro, student, pageSlug } = BIM_FOUNDATIONS_PACKS;
  return (
    <div className="grid items-stretch gap-8 md:grid-cols-2 md:gap-6">
      <PricingCard
        id="pack-pro"
        featured
        title={pro.shortLabel}
        audience={BIM_FOUNDATIONS_TARIFS.pro.audience}
        price={prices.pro}
        inclusions={BIM_FOUNDATIONS_TARIFS.inclusions}
        primaryCta={{ href: checkoutPath(pro.slug), label: "Payer en ligne", icon: CreditCard }}
        now={now}
      />
      <PricingCard
        id="pack-etudiant"
        title={student.shortLabel}
        audience={BIM_FOUNDATIONS_TARIFS.student.audience}
        note={BIM_FOUNDATIONS_TARIFS.student.note}
        price={prices.student}
        inclusions={BIM_FOUNDATIONS_TARIFS.inclusions}
        primaryCta={{
          href: studentProofPath(pageSlug),
          label: "Envoyer mon justificatif étudiant",
          icon: GraduationCap,
        }}
        secondaryCta={{ href: checkoutPath(student.slug), label: "J'ai déjà mon code : payer en ligne" }}
        now={now}
      />
    </div>
  );
}

export function BimPricingCards() {
  const prices = useBimPackPrices();
  const onPromotion = [prices.pro, prices.student].some(
    (state) => state.kind === "ready" && displayedPromotion(state.price) !== null,
  );
  const now = useNow(onPromotion);
  return <BimPricingCardsView prices={prices} now={now} />;
}
