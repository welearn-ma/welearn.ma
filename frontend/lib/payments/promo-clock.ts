/**
 * Horloge des promotions dans le navigateur (fin d'offre, comptes à rebours).
 *
 * Production : toujours Date.now(). L'aperçu ci-dessous n'existe qu'en
 * développement : `process.env.NODE_ENV` est remplacé par sa valeur au build
 * par Next, donc dans `next build` (export statique) la branche est du code
 * mort, retiré du bundle. Il est impossible de l'activer sur le site publié.
 *
 * Aperçu en local (`pnpm dev`) : ajouter à n'importe quelle URL
 *   ?promo-clock=2026-12-01T00:00:05Z   horloge décalée à cet instant
 *                                        (elle continue d'avancer)
 *   ?promo-clock=off                     retour à l'heure réelle
 * Le décalage est gardé pour l'onglet (sessionStorage). Il ne change que
 * l'affichage : les prix débités restent ceux calculés par le backend.
 */

const PARAM = "promo-clock";
const STORAGE_KEY = "wl-dev-promo-clock-offset";

let devOffset: number | null = null;

function readDevOffset(): number {
  if (typeof window === "undefined") return 0;
  try {
    const requested = new URL(window.location.href).searchParams.get(PARAM);
    if (requested === "off") {
      window.sessionStorage.removeItem(STORAGE_KEY);
      return 0;
    }
    if (requested) {
      const target = new Date(requested).getTime();
      if (!Number.isNaN(target)) {
        const offset = target - Date.now();
        window.sessionStorage.setItem(STORAGE_KEY, String(offset));
        console.info(`[promo-clock] aperçu : horloge des promotions à ${new Date(target).toISOString()}`);
        return offset;
      }
    }
    const stored = Number(window.sessionStorage.getItem(STORAGE_KEY));
    return Number.isFinite(stored) ? stored : 0;
  } catch {
    return 0;
  }
}

/** Instant courant (ms) pour les promotions. */
export function promoNow(): number {
  if (process.env.NODE_ENV !== "development") return Date.now();
  if (devOffset === null) devOffset = readDevOffset();
  return Date.now() + devOffset;
}
