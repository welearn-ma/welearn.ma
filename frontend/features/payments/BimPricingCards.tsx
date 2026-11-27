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
import { formatPromotionPercent } from "@/lib/payments/bim-promo";
import { GiftWrap } from "@/features/promo/GiftWrap";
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
  /**
   * Offre principale : ruban « Recommandé », carte sombre (fond
   * tarif-professionnels, texte blanc) et bouton plein. Sinon carte claire
   * (fond tarif-etudiants, texte sombre).
   */
  featured?: boolean;
  /** Horloge du compte à rebours (ms). */
  now: number;
};

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-wl-blue focus-visible:ring-offset-2";

/** Sur la carte sombre : anneau blanc, décalage de la couleur du fond. */
const focusRingOnDark =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B3A6E]";

const ctaBase =
  "inline-flex h-11 w-full items-center justify-center gap-2 rounded-md px-4 text-sm font-semibold transition-colors";

/**
 * Deux tons de carte. Fonds : images décoratives en CSS (aucun alt), en
 * cover, calées en bas ; couleur de repli = ton dominant de chaque image
 * (#0B3A6E / #E7F1FC). Les fonds ne changent pas la mise en page.
 */
type Tone = {
  card: string;
  /** Voile pour le contraste du texte (WCAG AA). */
  overlay: string;
  title: string;
  muted: string;
  price: string;
  struck: string;
  strong: string;
  clock: string;
  skeleton: string;
  divider: string;
  check: string;
  primaryCta: string;
  secondaryCta: string;
  focus: string;
};

const DARK: Tone = {
  card:
    "border-2 border-wl-blue bg-[#0B3A6E] bg-[url(/images/tarifs/tarif-professionnels.webp)] bg-cover bg-bottom bg-no-repeat shadow-[0_24px_70px_-36px_rgba(13,61,110,0.65)]",
  overlay: "bg-[linear-gradient(180deg,rgba(4,26,54,0.7)_0%,rgba(4,26,54,0.25)_36%,rgba(4,26,54,0.78)_58%,rgba(4,26,54,0.82)_100%)]",
  title: "text-white",
  muted: "text-white/90",
  price: "text-white",
  struck: "text-white/90",
  strong: "text-white",
  clock: "text-wl-highlight",
  skeleton: "bg-white/20",
  divider: "border-white/25",
  check: "text-wl-highlight",
  primaryCta: "bg-white text-wl-blue-dark hover:bg-wl-blue-tint",
  secondaryCta: "text-white",
  focus: focusRingOnDark,
};

const LIGHT: Tone = {
  card:
    "border border-wl-border bg-[#E7F1FC] bg-[url(/images/tarifs/tarif-etudiants.webp)] bg-cover bg-bottom bg-no-repeat shadow-[0_20px_60px_-40px_rgba(13,61,110,0.55)]",
  overlay: "bg-white/35",
  title: "text-wl-text",
  muted: "text-wl-text-secondary",
  price: "text-wl-blue",
  struck: "text-wl-text-secondary",
  strong: "text-wl-text",
  clock: "text-wl-orange-dark",
  skeleton: "bg-white/80",
  divider: "border-wl-blue/15",
  check: "text-wl-success",
  primaryCta: "border border-wl-blue bg-white text-wl-blue hover:bg-wl-blue-tint",
  secondaryCta: "text-wl-blue",
  focus: focusRing,
};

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
function PriceBlock({ price, now, tone }: { price: PackPriceState; now: number; tone: Tone }) {
  if (price.kind === "loading") {
    return (
      <div className="mt-5 min-h-[11rem] lg:min-h-[9.25rem]" aria-busy="true">
        <span className="sr-only">Chargement du tarif…</span>
        <div className="flex h-7 items-center">
          <div className={`h-5 w-24 animate-pulse rounded ${tone.skeleton}`} />
        </div>
        <div className={`mt-2 h-10 w-44 animate-pulse rounded ${tone.skeleton}`} />
      </div>
    );
  }

  if (price.kind === "unavailable") {
    return (
      <div className="mt-5 flex min-h-[11rem] lg:min-h-[9.25rem] items-center">
        <p className={`text-sm ${tone.muted}`}>
          Le tarif n&apos;a pas pu être chargé. Il s&apos;affiche sur la page de paiement.
        </p>
      </div>
    );
  }

  const promotion = displayedPromotion(price.price);
  const offerEnd = promotion ? formatOfferEnd(promotion.ends_at) : null;
  const countdown = promotion ? formatCountdown(promotion.ends_at, now) : null;

  return (
    <div className="mt-5 min-h-[11rem] lg:min-h-[9.25rem]">
      {/* Ligne réservée (h-7) : prix barré + badge en promotion, vide sinon. */}
      <div className={`flex h-7 items-center gap-2 text-sm ${tone.struck}`}>
        {promotion ? (
          <>
            <p>
              <span className="sr-only">Prix normal : </span>
              <s>{formatPackAmount(price.price.list)} TTC</s>
            </p>
            <PromotionBadge label={formatPromotionBadge(promotion)} />
          </>
        ) : null}
      </div>
      <p className="mt-2 flex h-10 items-baseline gap-1.5">
        {promotion ? <span className="sr-only">Prix {promotion.label} : </span> : null}
        <span className={`text-4xl font-bold tracking-tight ${tone.price}`}>
          {formatPackAmount(promotion ? price.price.amount : price.price.list)}
        </span>
        <span className={`text-sm font-semibold ${tone.muted}`}>TTC</span>
      </p>
      {promotion ? (
        <div className={`mt-3 space-y-1 text-xs leading-5 ${tone.muted}`}>
          {offerEnd ? <p>Offre valable jusqu&apos;au {offerEnd}</p> : null}
          {countdown ? (
            <p className={`flex items-center gap-1 font-medium ${tone.strong}`}>
              <Clock className={`h-3.5 w-3.5 shrink-0 ${tone.clock}`} aria-hidden="true" />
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
  const PrimaryIcon = primaryCta.icon;
  const tone = featured ? DARK : LIGHT;
  // Paquet cadeau Black Friday : seulement si la promotion baisse le prix et
  // n'est pas terminée (la carte affiche déjà le texte : badge, fin, compte à rebours).
  const promotion = price.kind === "ready" ? displayedPromotion(price.price) : null;
  const wrapped = promotion !== null && new Date(promotion.ends_at).getTime() > now;

  return (
    <article
      aria-labelledby={`${id}-title`}
      className={`relative isolate flex flex-col rounded-2xl p-6 sm:p-7 ${tone.card}`}
    >
      {/* Voile de contraste, sous le contenu (decoratif). */}
      <div aria-hidden="true" className={`pointer-events-none absolute inset-0 -z-10 rounded-[inherit] ${tone.overlay}`} />

      {featured ? (
        <p className="absolute -top-3.5 left-6 rounded-full border border-wl-blue bg-white px-3 py-1 text-xs font-semibold uppercase tracking-wide text-wl-blue-dark shadow-sm">
          Recommandé
        </p>
      ) : null}

      {wrapped && promotion ? (
        <GiftWrap
          size="lg"
          emphasis={featured}
          radius={featured ? 14 : 15}
          percentLabel={formatPromotionPercent(promotion)}
          promotionLabel={promotion.label}
        />
      ) : null}

      {/* Marge droite permanente : le coin du paquet cadeau ne recouvre jamais le texte. */}
      <h3 id={`${id}-title`} className={`min-h-7 pr-24 text-xl font-bold ${tone.title}`}>
        {title}
      </h3>
      <p className={`mt-2 min-h-10 pr-20 text-sm leading-5 ${tone.muted}`}>{audience}</p>

      <PriceBlock price={price} now={now} tone={tone} />

      {note ? (
        <p className="mb-4 rounded-lg bg-wl-blue-tint px-3 py-2 text-xs leading-5 text-wl-text">
          {note}
        </p>
      ) : null}

      <div className="space-y-3">
        <Link
          href={primaryCta.href}
          className={`${ctaBase} ${tone.primaryCta} ${tone.focus}`}
        >
          {PrimaryIcon ? <PrimaryIcon className="h-4 w-4" aria-hidden="true" /> : null}
          {primaryCta.label}
        </Link>
        {secondaryCta ? (
          <Link
            href={secondaryCta.href}
            className={`block rounded text-center text-sm font-medium underline underline-offset-2 hover:no-underline ${tone.secondaryCta} ${tone.focus}`}
          >
            {secondaryCta.label}
          </Link>
        ) : null}
      </div>

      <div className={`mt-6 border-t pt-5 ${tone.divider}`}>
        <p className={`text-sm font-semibold ${tone.strong}`}>Inclus</p>
        <ul className="mt-3 space-y-2.5">
          {inclusions.map((item) => (
            <li key={item} className={`flex gap-2.5 text-sm leading-5 ${tone.strong}`}>
              <Check className={`mt-0.5 h-4 w-4 shrink-0 ${tone.check}`} aria-hidden="true" />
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
