import type { BimPromoState } from "@/lib/payments/bim-promo";

/**
 * « Indice » de promotion pour réserver, AVANT l'affichage, la place du
 * bandeau rouge de la page tarifs (pas de décalage à l'arrivée des données),
 * sans laisser d'espace vide une fois la promotion terminée.
 *
 * Le navigateur garde la date de fin de la dernière promotion vue via l'API
 * (localStorage). Le script en tête de page (PROMO_HINT_SCRIPT, app/layout.tsx)
 * pose `data-promo-hint` sur <html> seulement si cette fin n'est pas passée ;
 * globals.css réserve alors la hauteur du bandeau. Promotion terminée,
 * désactivée ou jamais vue : rien n'est réservé. Aucune date dans le code.
 */

export const PROMO_HINT_KEY = "wl-promo-hint";
export const PROMO_HINT_ATTRIBUTE = "data-promo-hint";

/** Script en ligne de <head> : quelques octets, jamais d'erreur (stockage bloqué). */
export const PROMO_HINT_SCRIPT = `try{var e=Date.parse(localStorage.getItem("${PROMO_HINT_KEY}")||"");if(e>Date.now())document.documentElement.setAttribute("${PROMO_HINT_ATTRIBUTE}","")}catch(_){}`;

/** Mémorise (promotion en cours) ou efface (aucune promotion) l'indice ; rien pendant le chargement. */
export function writePromoHint(promo: BimPromoState): void {
  if (promo.kind === "loading") return;
  try {
    if (promo.kind === "active") {
      window.localStorage.setItem(PROMO_HINT_KEY, promo.promotion.ends_at);
    } else {
      window.localStorage.removeItem(PROMO_HINT_KEY);
    }
  } catch {
    // Stockage indisponible : pas de réservation, rien d'autre ne change.
  }
}
