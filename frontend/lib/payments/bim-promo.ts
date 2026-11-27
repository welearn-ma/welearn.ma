import { casablancaParts } from "@/lib/casablanca-time";
import type { PublicPromotion } from "@/lib/api/payments";
import type { LiveEntry } from "@/lib/payments/live-price-store";
import { formatOfferEnd } from "@/lib/payments/format";
import { displayedPromotion, type PackPrice } from "@/lib/payments/tarifs";

/**
 * État de la promotion BIM Foundations pour les visuels « Black Friday »
 * (ruban, bandeaux, barre mobile). Logique pure, testée dans
 * lib/payments/__tests__/bim-promo.test.ts. Pourcentage, libellé et date
 * de fin viennent TOUJOURS des données de l'API, jamais du code.
 */

/** Chargement, prix lu, ou indisponible (API injoignable, produit inactif : aucun montant affiché). */
export type PackPriceState = LiveEntry<PackPrice>;

export type BimPackPrices = { pro: PackPriceState; student: PackPriceState };

export type BimPromoState =
  /** Prix pas encore chargés : rien n'est affiché (place réservée si besoin). */
  | { kind: "loading" }
  /** Pas de promotion en cours (inactive, désactivée ou terminée). */
  | { kind: "none" }
  | {
      kind: "active";
      promotion: PublicPromotion;
      /** Pack en promotion le moins cher : « dès … », avec son prix normal. */
      lowest: { amount: number; list: number };
    };

/**
 * Promotion en cours pour BIM Foundations : au moins un pack dont le prix
 * baisse réellement, et dont la fin (exclue) n'est pas atteinte à `now`
 * (la page reste juste même si la relecture de l'API n'a pas encore eu lieu).
 */
export function bimPromoState(prices: BimPackPrices, now: number): BimPromoState {
  const states = [prices.pro, prices.student];
  if (states.some((state) => state.kind === "loading")) return { kind: "loading" };

  const onPromotion = states.flatMap((state) => {
    if (state.kind !== "ready") return [];
    const promotion = displayedPromotion(state.price);
    if (!promotion) return [];
    const end = new Date(promotion.ends_at).getTime();
    if (Number.isNaN(end) || end <= now) return [];
    return [{ promotion, price: state.price }];
  });
  if (onPromotion.length === 0) return { kind: "none" };

  const lowest = onPromotion.reduce((best, item) => (item.price.amount < best.price.amount ? item : best));
  return {
    kind: "active",
    promotion: onPromotion[0].promotion,
    lowest: { amount: lowest.price.amount, list: lowest.price.list },
  };
}

/** « −25 % » : signe moins U+2212, espace fine insécable U+202F avant « % ». */
export function formatPromotionPercent(promotion: { percent_off: number }): string {
  const value = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 }).format(promotion.percent_off);
  return `−${value} %`;
}

/**
 * Fin courte, heure de Casablanca, dernière minute incluse :
 * « lundi 30/11 à 23h59 » (ou « lundi 30/11 » sans l'heure). null si la
 * date est illisible.
 */
export function formatOfferEndShort(endsAt: string, { time = true }: { time?: boolean } = {}): string | null {
  const end = new Date(endsAt).getTime();
  if (Number.isNaN(end)) return null;
  const p = casablancaParts(new Date(end - 1), {
    weekday: "long",
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
  const day = `${p.weekday} ${p.day}/${p.month}`;
  return time ? `${day} à ${p.hour}h${p.minute}` : day;
}

/** Texte réel (lecteurs d'écran) associé aux visuels décoratifs. */
export function promotionScreenReaderText(promotion: PublicPromotion): string {
  const end = formatOfferEnd(promotion.ends_at);
  return `Promotion ${promotion.label} : ${formatPromotionPercent(promotion)}${end ? ` jusqu'au ${end}` : ""}`;
}
