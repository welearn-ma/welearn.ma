"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { BIM_FOUNDATIONS_PACKS } from "@/data/payment";
import { fetchProduct, getPaymentsApiBaseUrl } from "@/lib/api/payments";
import {
  bimPromoState,
  type BimPackPrices,
  type BimPromoState,
  type PackPriceState,
} from "@/lib/payments/bim-promo";
import { toPackPrice } from "@/lib/payments/tarifs";

export type { BimPackPrices, PackPriceState } from "@/lib/payments/bim-promo";

/** Au-delà, setTimeout se déclencherait immédiatement (2^31 − 1 ms). */
const MAX_TIMER_MS = 2_147_483_647;
/** Relecture si les prix ont plus de 5 min quand un composant s'abonne. */
const MAX_AGE_MS = 5 * 60 * 1000;

const LOADING: BimPackPrices = { pro: { kind: "loading" }, student: { kind: "loading" } };

/*
 * Magasin partagé (un seul couple de requêtes par chargement de page, quel
 * que soit le nombre de visuels affichés) : GET /api/payments/products/:slug
 * pour les deux packs, heure du serveur, promotion comprise. Rien n'est figé
 * dans le site statique. À la fin de la promotion, les prix sont relus.
 */
let snapshot: BimPackPrices = LOADING;
let loadedAt = 0;
let inFlight = false;
let refreshTimer: number | undefined;
const listeners = new Set<() => void>();

async function loadPrice(baseUrl: string | null, slug: string): Promise<PackPriceState> {
  if (!baseUrl) return { kind: "unavailable" };
  try {
    const product = await fetchProduct(baseUrl, slug);
    return product ? { kind: "ready", price: toPackPrice(product) } : { kind: "unavailable" };
  } catch {
    return { kind: "unavailable" };
  }
}

function promotionEnd(state: PackPriceState): string | null {
  return state.kind === "ready" ? (state.price.promotion?.ends_at ?? null) : null;
}

function scheduleRefresh(): void {
  window.clearTimeout(refreshTimer);
  const endsAt = promotionEnd(snapshot.pro) ?? promotionEnd(snapshot.student);
  if (!endsAt) return;
  const delay = new Date(endsAt).getTime() - Date.now() + 1000;
  if (!(delay <= MAX_TIMER_MS)) return;
  refreshTimer = window.setTimeout(load, Math.max(delay, 0));
}

function load(): void {
  if (inFlight) return;
  inFlight = true;
  const { pro, student } = BIM_FOUNDATIONS_PACKS;
  const baseUrl = getPaymentsApiBaseUrl();
  void Promise.all([loadPrice(baseUrl, pro.slug), loadPrice(baseUrl, student.slug)]).then(
    ([proPrice, studentPrice]) => {
      inFlight = false;
      loadedAt = Date.now();
      snapshot = { pro: proPrice, student: studentPrice };
      scheduleRefresh();
      listeners.forEach((listener) => listener());
    },
  );
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  if (Date.now() - loadedAt > MAX_AGE_MS) load();
  return () => {
    listeners.delete(listener);
  };
}

/** Prix des deux packs BIM Foundations (chargement : { kind: "loading" }). */
export function useBimPackPrices(): BimPackPrices {
  return useSyncExternalStore(
    subscribe,
    () => snapshot,
    () => LOADING,
  );
}

/**
 * Promotion BIM Foundations en cours (pourcentage, fin, pack le moins cher),
 * ou "none" / "loading". Bascule en "none" à l'instant exact de la fin, même
 * avant la relecture de l'API.
 */
export function useBimPromotion(): BimPromoState {
  const prices = useBimPackPrices();
  const [now, setNow] = useState(() => Date.now());
  const state = bimPromoState(prices, now);
  const endsAt = state.kind === "active" ? state.promotion.ends_at : null;

  useEffect(() => {
    if (!endsAt) return;
    const delay = new Date(endsAt).getTime() - Date.now();
    if (!(delay <= MAX_TIMER_MS)) return;
    const timer = window.setTimeout(() => setNow(Date.now()), Math.max(delay, 0) + 50);
    return () => window.clearTimeout(timer);
  }, [endsAt]);

  return state;
}

/** Horloge pour le compte à rebours (toutes les 30 s, seulement si `active`). */
export function useNow(active: boolean): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, [active]);
  return now;
}
