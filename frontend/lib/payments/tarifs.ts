import { BIM_FOUNDATIONS_PACKS } from "@/data/payment";
import type { ProductInfo, PublicPromotion } from "@/lib/api/payments";
import { formatAmountMad, formatWholeAmountMad } from "@/lib/payments/format";

/**
 * Page tarifs d'une formation et cible du bouton principal du hero.
 * Logique pure (testée dans lib/payments/__tests__/tarifs.test.ts).
 */

/** Ancre du formulaire d'inscription de la page formation (inchangé). */
export const REGISTRATION_FORM_ANCHOR = "#registration-form";

/** Formations qui ont une page tarifs (paiement en ligne). */
export function hasTarifsPage(formationSlug: string): boolean {
  return formationSlug === BIM_FOUNDATIONS_PACKS.pageSlug;
}

/** « /formations/<slug>/tarifs/ » (slash final : export statique). */
export function tarifsPath(formationSlug: string): string {
  return `/formations/${encodeURIComponent(formationSlug)}/tarifs/`;
}

/** Formulaire d'inscription de la page formation, depuis une autre page. */
export function registrationFormPath(formationSlug: string): string {
  return `/formations/${encodeURIComponent(formationSlug)}/${REGISTRATION_FORM_ANCHOR}`;
}

/**
 * Bouton principal du hero : page tarifs quand le paiement en ligne est
 * ouvert et que la formation en a une ; sinon le formulaire d'inscription,
 * comme avant.
 */
export function heroPrimaryHref(formationSlug: string, paymentLive: boolean): string {
  return paymentLive && hasTarifsPage(formationSlug)
    ? tarifsPath(formationSlug)
    : REGISTRATION_FORM_ANCHOR;
}

/** Prix d'un pack tel que renvoyé par GET /api/payments/products/:slug. */
export type PackPrice = {
  /** Prix catalogue TTC. */
  list: number;
  /** Montant à payer TTC (promotion en cours comprise). */
  amount: number;
  promotion: PublicPromotion | null;
};

export function toPackPrice(product: ProductInfo): PackPrice {
  return {
    list: product.list_amount_mad,
    amount: product.amount_mad,
    promotion: product.promotion,
  };
}

/** Promotion à afficher : seulement si elle baisse réellement le prix. */
export function displayedPromotion(price: PackPrice): PublicPromotion | null {
  return price.promotion && price.amount < price.list ? price.promotion : null;
}

/** « 8 500 MAD », « 6 375 MAD » ; décimales seulement si le montant en a. */
export function formatPackAmount(amount: number): string {
  return Number.isInteger(amount) ? formatWholeAmountMad(amount) : formatAmountMad(amount);
}

/**
 * Temps restant jusqu'à la fin RÉELLE d'une offre : « 3 j 08 h 12 min »,
 * « 08 h 12 min », « 12 min », « moins d'une minute ». null si l'offre est
 * terminée ou la date illisible.
 */
export function formatCountdown(endsAt: string, now: number): string | null {
  const end = new Date(endsAt).getTime();
  if (Number.isNaN(end) || end <= now) return null;
  const totalMinutes = Math.floor((end - now) / 60_000);
  if (totalMinutes < 1) return "moins d'une minute";
  const days = Math.floor(totalMinutes / 1440);
  const hours = Math.floor((totalMinutes % 1440) / 60);
  const minutes = totalMinutes % 60;
  const pad = (value: number) => String(value).padStart(2, "0");
  if (days > 0) return `${days} j ${pad(hours)} h ${pad(minutes)} min`;
  if (hours > 0) return `${pad(hours)} h ${pad(minutes)} min`;
  return `${minutes} min`;
}
