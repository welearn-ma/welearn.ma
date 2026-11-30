import type { ProductInfo, PublicPromotion } from "@/lib/api/payments";
import { formatAmountMad } from "@/lib/payments/format";
import type { PackPrice } from "@/lib/payments/tarifs";

/**
 * Fin des promotions dans le navigateur. Le backend reste la seule source des
 * prix : ces fonctions retirent seulement, à l'instant exact de sa fin
 * (ends_at, exclu), une promotion déjà reçue, en attendant la relecture de
 * l'API. Logique pure (lib/payments/__tests__/promo-expiry.test.ts).
 */

/** Fin (ms) d'une promotion ; null si absente ou illisible. */
export function promotionEndMs(promotion: PublicPromotion | null | undefined): number | null {
  if (!promotion) return null;
  const end = new Date(promotion.ends_at).getTime();
  return Number.isNaN(end) ? null : end;
}

/** La promotion est-elle terminée à `now` (fin exclue) ? Illisible : terminée. */
export function promotionEnded(promotion: PublicPromotion | null | undefined, now: number): boolean {
  if (!promotion) return false;
  const end = promotionEndMs(promotion);
  return end === null || end <= now;
}

/** Prix d'un pack après la fin de sa promotion : prix catalogue, sans promotion. */
export function expirePackPrice(price: PackPrice, now: number): PackPrice {
  if (!promotionEnded(price.promotion, now)) return price;
  return { list: price.list, amount: price.list, promotion: null };
}

/** Produit (page de paiement) après la fin de sa promotion : prix catalogue. */
export function expireProduct(product: ProductInfo, now: number): ProductInfo {
  if (!promotionEnded(product.promotion, now)) return product;
  return { ...product, amount_mad: product.list_amount_mad, discount_mad: 0, promotion: null };
}

/** Montants affichés au client sur la page de paiement (sans code). */
export type DisplayedPricing = {
  amount: number;
  list: number;
  promotion: PublicPromotion | null;
};

/** Montant confirmé, posté à /cmi/init : « 6375.00 » (point, 2 décimales). */
export function formatExpectedAmount(amount: number): string {
  return (Math.round(amount * 100) / 100).toFixed(2);
}

/** Le prix relu au moment de payer diffère-t-il de celui affiché ? */
export function pricingChanged(displayed: DisplayedPricing, fresh: ProductInfo): boolean {
  return displayed.amount !== fresh.amount_mad || displayed.list !== fresh.list_amount_mad;
}

/**
 * Avis affiché quand le prix a changé entre l'affichage et le paiement (fin
 * ou désactivation d'une promotion) : nouveau montant, nouvelle confirmation.
 */
export function priceChangedMessage(displayed: DisplayedPricing, fresh: ProductInfo): string {
  const newAmount = `${formatAmountMad(fresh.amount_mad)} TTC`;
  const oldAmount = `${formatAmountMad(displayed.amount)} TTC`;
  const what =
    displayed.promotion && !fresh.promotion
      ? `L'offre ${displayed.promotion.label} est terminée : le prix est maintenant de ${newAmount} (au lieu de ${oldAmount}).`
      : `Le prix de cette offre a changé : il est maintenant de ${newAmount} (au lieu de ${oldAmount}).`;
  return `${what} Aucun paiement n'a été effectué. Vérifiez le récapitulatif, puis cliquez de nouveau sur « Payer » pour confirmer.`;
}
