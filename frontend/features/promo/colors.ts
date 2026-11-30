/**
 * Couleurs des visuels de promotion (ruban, nœud, bandeaux), partagées par
 * GiftWrap, SatinBow, PromoBars et BimPromoPlacements : une seule source.
 */
export const PROMO_COLORS = {
  /** Ruban et bandeau d'annonce. */
  black: "#111111",
  /** Liserés dorés. */
  gold: "#C9A24A",
  /** Texte or plus clair : contraste AA sur le noir (≥ 7:1). */
  goldText: "#E8CB78",
  /**
   * Rouge du bandeau en haut de la page tarifs (texte blanc : 6,5:1, AA) ;
   * couleur de base du nœud en satin.
   */
  red: "#B91C1C",
  /** Nuances du satin, dérivées du rouge (plis, ombres, reflets). */
  redLight: "#DE4038",
  redDark: "#7F1212",
  redDeep: "#520A0A",
  /** Reflet blanc légèrement doré, le long du haut des boucles. */
  sheen: "#FFF1DA",
} as const;
