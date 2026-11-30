"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { BIM_FOUNDATIONS_PACKS } from "@/data/payment";
import { fetchProduct, getPaymentsApiBaseUrl } from "@/lib/api/payments";
import { bimPromoState, type BimPackPrices, type BimPromoState } from "@/lib/payments/bim-promo";
import {
  createLivePriceStore,
  type FetchResult,
  type LiveClock,
  type LivePriceStore,
} from "@/lib/payments/live-price-store";
import { promoNow } from "@/lib/payments/promo-clock";
import { expirePackPrice, promotionEndMs } from "@/lib/payments/promo-expiry";
import { toPackPrice, type PackPrice } from "@/lib/payments/tarifs";

export type { BimPackPrices, PackPriceState } from "@/lib/payments/bim-promo";

/** Au-delà, setTimeout se déclencherait immédiatement (2^31 − 1 ms). */
const MAX_TIMER_MS = 2_147_483_647;

/** Horloge et minuteries du navigateur pour les magasins de prix. */
export const browserLiveClock: LiveClock = {
  now: promoNow,
  wall: () => Date.now(),
  setTimer: (callback, ms) => window.setTimeout(callback, Math.min(ms, MAX_TIMER_MS)),
  clearTimer: (handle) => window.clearTimeout(handle as number),
  isHidden: () => document.visibilityState === "hidden",
  watchVisibility: (onVisible) => {
    const listener = () => {
      if (document.visibilityState === "visible") onVisible();
    };
    document.addEventListener("visibilitychange", listener);
    return () => document.removeEventListener("visibilitychange", listener);
  },
};

/** Lecture d'un produit pour un magasin de prix (404 : indisponible). */
export async function fetchLiveProduct<T>(
  slug: string,
  map: (product: NonNullable<Awaited<ReturnType<typeof fetchProduct>>>) => T,
): Promise<FetchResult<T>> {
  const baseUrl = getPaymentsApiBaseUrl();
  if (!baseUrl) return { kind: "missing" };
  try {
    const product = await fetchProduct(baseUrl, slug);
    return product ? { kind: "ready", price: map(product) } : { kind: "missing" };
  } catch {
    return { kind: "error" };
  }
}

/*
 * Magasin partagé (un seul couple de requêtes par chargement de page, quel
 * que soit le nombre de visuels affichés) : GET /api/payments/products/:slug
 * pour les deux packs, heure du serveur, promotion comprise. Rien n'est figé
 * dans le site statique. À la fin de la promotion, tout repasse au prix
 * normal sur place (voir lib/payments/live-price-store.ts).
 */
const bimStore: LivePriceStore<"pro" | "student", PackPrice> = createLivePriceStore({
  keys: ["pro", "student"] as const,
  fetchOne: (key) => fetchLiveProduct(BIM_FOUNDATIONS_PACKS[key].slug, toPackPrice),
  expire: expirePackPrice,
  promotionEnd: (price) => promotionEndMs(price.promotion),
  clock: browserLiveClock,
});

/** Prix des deux packs BIM Foundations (chargement : { kind: "loading" }). */
export function useBimPackPrices(): BimPackPrices {
  return useSyncExternalStore(bimStore.subscribe, bimStore.getSnapshot, bimStore.getServerSnapshot);
}

/**
 * Promotion BIM Foundations en cours (pourcentage, fin, pack le moins cher),
 * ou "none" / "loading". Repasse à "none" à l'instant exact de la fin (le
 * magasin retire la promotion à ends_at), même avant la relecture de l'API.
 */
export function useBimPromotion(): BimPromoState {
  return bimPromoState(useBimPackPrices(), promoNow());
}

/** Horloge pour les comptes à rebours (toutes les 30 s, seulement si `active`). */
export function useNow(active: boolean): number {
  const [now, setNow] = useState(() => promoNow());
  useEffect(() => {
    if (!active) return;
    setNow(promoNow());
    const timer = window.setInterval(() => setNow(promoNow()), 30_000);
    return () => window.clearInterval(timer);
  }, [active]);
  return now;
}
