"use client";

import { useCallback, useEffect, useState } from "react";
import { BIM_FOUNDATIONS_PACKS } from "@/data/payment";
import { fetchProduct, getPaymentsApiBaseUrl } from "@/lib/api/payments";
import { toPackPrice, type PackPrice } from "@/lib/payments/tarifs";

export type PackPriceState =
  | { kind: "loading" }
  | { kind: "ready"; price: PackPrice }
  /** API injoignable ou produit inactif : aucun montant affiché. */
  | { kind: "unavailable" };

export type BimPackPrices = { pro: PackPriceState; student: PackPriceState };

/** Au-delà, setTimeout se déclencherait immédiatement (2^31 − 1 ms). */
const MAX_TIMER_MS = 2_147_483_647;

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

/**
 * Prix des deux packs BIM Foundations lus au chargement via
 * GET /api/payments/products/:slug (heure du serveur, promotion comprise) :
 * rien n'est figé dans le site statique. À la fin de la promotion affichée,
 * les prix sont relus : la page ouverte revient seule aux prix normaux.
 */
export function useBimPackPrices(): BimPackPrices {
  const { pro, student } = BIM_FOUNDATIONS_PACKS;
  const [prices, setPrices] = useState<BimPackPrices>({
    pro: { kind: "loading" },
    student: { kind: "loading" },
  });

  const refresh = useCallback(() => {
    const baseUrl = getPaymentsApiBaseUrl();
    void Promise.all([loadPrice(baseUrl, pro.slug), loadPrice(baseUrl, student.slug)]).then(
      ([proPrice, studentPrice]) => setPrices({ pro: proPrice, student: studentPrice }),
    );
  }, [pro.slug, student.slug]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const endsAt = promotionEnd(prices.pro) ?? promotionEnd(prices.student);
  useEffect(() => {
    if (!endsAt) return;
    const delay = new Date(endsAt).getTime() - Date.now() + 1000;
    if (!(delay <= MAX_TIMER_MS)) return;
    const timer = window.setTimeout(refresh, Math.max(delay, 0));
    return () => window.clearTimeout(timer);
  }, [endsAt, refresh]);

  return prices;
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
