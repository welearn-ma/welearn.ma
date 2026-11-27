"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { useSearchParams } from "next/navigation";
import { AlertCircle, FlaskConical } from "lucide-react";
import {
  BIM_FOUNDATIONS_PACKS,
  TEST_PAYMENT_PRODUCT,
  studentProofPath,
} from "@/data/payment";
import { getPaymentsApiBaseUrl, parseProductSlug, type ProductInfo } from "@/lib/api/payments";
import { createLivePriceStore, type LiveEntry } from "@/lib/payments/live-price-store";
import { expireProduct, promotionEndMs } from "@/lib/payments/promo-expiry";
import { normalizeCode } from "@/lib/payments/code";
import { formatAmountMad } from "@/lib/payments/format";
import { CheckoutForm, type CheckoutProduct } from "./CheckoutForm";
import { browserLiveClock, fetchLiveProduct } from "./useBimPackPrices";
import {
  PaymentContactLine,
  PaymentResultFallback,
  PaymentResultHeader,
  PaymentResultShell,
  PaymentResultText,
} from "./PaymentResult";

const LOADING: LiveEntry<ProductInfo> = { kind: "loading" };
const NO_STORE: LiveEntry<ProductInfo> = { kind: "unavailable" };
const noopSubscribe = () => () => undefined;

/** Page de dépôt du justificatif associée à un produit « étudiant ». */
function proofPathFor(slug: string): string | undefined {
  return slug === BIM_FOUNDATIONS_PACKS.student.slug
    ? studentProofPath(BIM_FOUNDATIONS_PACKS.pageSlug)
    : undefined;
}

function toCheckoutProduct(product: ProductInfo): CheckoutProduct {
  const isTest = product.slug === TEST_PAYMENT_PRODUCT.slug;
  return {
    slug: product.slug,
    label: product.label,
    // Montants renvoyés par le backend (jamais une valeur codée en dur) :
    // montant à payer, promotion en cours comprise.
    displayAmount: formatAmountMad(product.amount_mad),
    pricing: {
      amount: product.amount_mad,
      list: product.list_amount_mad,
      discount: product.discount_mad,
      promotion: product.promotion,
    },
    codeMode: isTest ? "none" : product.requires_student_code ? "required" : "optional",
    proofPath: product.requires_student_code ? proofPathFor(product.slug) : undefined,
  };
}

/**
 * /paiement/?produit=<slug>[&code=<WL-XXXX-XXXX>] : libellé, prix et
 * promotion en cours lus via GET /api/payments/products/<slug> (heure du
 * serveur). Seuls `produit` et `code` (lien de l'e-mail de validation,
 * pré-remplit le champ si son format est valide) sont lus dans l'URL ;
 * jamais l'e-mail.
 *
 * `code` est lu une seule fois puis retiré de la barre d'adresse
 * (history.replaceState, `produit` conservé) : il ne reste ni dans l'URL
 * affichée ni dans l'historique.
 *
 * Promotion affichée : retirée sur place à sa fin exacte (prix catalogue,
 * champs saisis conservés), puis le produit est relu ; relu aussi toutes les
 * 2 min (désactivation dans l'admin). Au moment de payer, CheckoutForm relit
 * le prix et demande une nouvelle confirmation s'il a changé.
 */
export function ProductCheckout() {
  const searchParams = useSearchParams();
  const slug = parseProductSlug(searchParams.get("produit"));
  // Lu au premier rendu : replaceState met à jour useSearchParams, le code
  // doit survivre à son retrait de l'URL.
  const [linkCode] = useState(() => normalizeCode(searchParams.get("code") ?? ""));
  const baseUrl = getPaymentsApiBaseUrl();

  useEffect(() => {
    const url = new URL(window.location.href);
    if (!url.searchParams.has("code")) return;
    url.searchParams.delete("code");
    window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
  }, []);

  // Un magasin de prix par produit (GET /api/payments/products/:slug).
  const store = useMemo(
    () =>
      slug && baseUrl
        ? createLivePriceStore({
            keys: ["product"] as const,
            fetchOne: () => fetchLiveProduct(slug, (product) => product),
            expire: expireProduct,
            promotionEnd: (product: ProductInfo) => promotionEndMs(product.promotion),
            clock: browserLiveClock,
          })
        : null,
    [slug, baseUrl],
  );
  const entry: LiveEntry<ProductInfo> = useSyncExternalStore(
    store?.subscribe ?? noopSubscribe,
    () => (store ? store.getSnapshot().product : NO_STORE),
    () => LOADING,
  );

  if (!slug || !baseUrl || entry.kind !== "ready") {
    if (slug && baseUrl && entry.kind === "loading") {
      return <PaymentResultFallback />;
    }
    const missing = !slug || (entry.kind === "unavailable" && entry.missing);
    return (
      <PaymentResultShell>
        <PaymentResultHeader
          tone="warning"
          icon={AlertCircle}
          title={missing ? "Offre indisponible" : "Paiement indisponible"}
        />
        <PaymentResultText>
          {missing
            ? "Cette offre n'est pas disponible au paiement en ligne."
            : "Le paiement en ligne est momentanément indisponible. Merci de réessayer plus tard ou de nous contacter."}
        </PaymentResultText>
        <PaymentContactLine />
      </PaymentResultShell>
    );
  }

  const product = entry.price;
  const isTest = product.slug === TEST_PAYMENT_PRODUCT.slug;
  return (
    <section className="bg-wl-gray-light py-10 sm:py-14">
      <div className="mx-auto max-w-2xl px-4">
        {isTest ? (
          <div
            role="note"
            className="mb-6 flex items-start gap-2 rounded-xl border border-wl-orange/40 bg-wl-orange-tint px-4 py-3 text-sm font-medium text-wl-text"
          >
            <FlaskConical className="mt-0.5 h-4 w-4 shrink-0 text-wl-orange" aria-hidden="true" />
            <p>Page de test — paiement CMI (environnement de test)</p>
          </div>
        ) : null}
        <CheckoutForm
          product={toCheckoutProduct(product)}
          initialCode={linkCode}
          onPricingChanged={(fresh) => store?.put("product", fresh)}
        />
      </div>
    </section>
  );
}
