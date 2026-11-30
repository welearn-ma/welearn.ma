import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CheckoutForm, type CheckoutProduct } from "@/features/payments/CheckoutForm";
import { BimPricingCardsView } from "@/features/payments/BimPricingCards";
import { BimTarifsTeaserView } from "@/features/payments/BimTarifsTeaser";
import {
  BimPromoCornerView,
  HeroPromoBowView,
  HeroPromoNoteView,
  TarifsPromoBannerView,
} from "@/features/promo/BimPromoPlacements";
import { PromoAnnouncementBarView, StickyPromoCtaView } from "@/features/promo/PromoBars";
import type { ProductInfo } from "@/lib/api/payments";
import { bimPromoState, type BimPackPrices } from "@/lib/payments/bim-promo";
import { formatAmountMad } from "@/lib/payments/format";
import { expirePackPrice, expireProduct } from "@/lib/payments/promo-expiry";

/*
 * Inventaire complet des éléments Black Friday, dans chaque état de la
 * promotion, avec les données telles que l'API les renvoie (le backend
 * évalue la fenêtre [starts_at, ends_at[ et le drapeau actif à l'heure du
 * serveur : backend/src/payments/__tests__/promotions.test.ts).
 *
 *   avant starts_at        API : prix catalogue, promotion null
 *   pendant                API : prix promo + promotion
 *   après ends_at          API : prix catalogue, promotion null
 *   désactivée (admin)     API : prix catalogue, promotion null
 *   page ouverte à la fin  données « promo » encore en mémoire, horloge à
 *                          ends_at : le magasin de prix les remplace par le
 *                          prix catalogue (live-price-store.test.ts)
 */

const BLACK_FRIDAY = { label: "Black Friday", percent_off: 25, ends_at: "2026-12-01T00:00:00+00:00" };
const BEFORE = new Date("2026-11-26T23:59:59Z").getTime();
const INSIDE = new Date("2026-11-28T10:00:00Z").getTime();
const END = new Date("2026-12-01T00:00:00Z").getTime();
const AFTER = new Date("2026-12-01T00:30:00Z").getTime();

const ready = (list: number, amount: number, promotion: typeof BLACK_FRIDAY | null) =>
  ({ kind: "ready", price: { list, amount, promotion } }) as const;
const PROMO_PRICES: BimPackPrices = { pro: ready(8500, 6375, BLACK_FRIDAY), student: ready(5000, 3750, BLACK_FRIDAY) };
const NORMAL_PRICES: BimPackPrices = { pro: ready(8500, 8500, null), student: ready(5000, 5000, null) };
/** Ce que le magasin affiche quand l'horloge atteint ends_at, page ouverte. */
const LIVE_EXPIRED: BimPackPrices = {
  pro: ready(8500, 8500, null),
  student: ready(5000, 5000, null),
};

const PRO_PRODUCT: ProductInfo = {
  slug: "bim-foundations-pro",
  label: "BIM Foundations Professional — Pack Professionnels",
  amount_mad: 6375,
  list_amount_mad: 8500,
  discount_mad: 2125,
  requires_student_code: false,
  promotion: BLACK_FRIDAY,
};
const PRO_PRODUCT_NORMAL: ProductInfo = { ...PRO_PRODUCT, amount_mad: 8500, discount_mad: 0, promotion: null };

type State = { name: string; now: number; prices: BimPackPrices; product: ProductInfo; promo: boolean };

const STATES: State[] = [
  { name: "before starts_at", now: BEFORE, prices: NORMAL_PRICES, product: PRO_PRODUCT_NORMAL, promo: false },
  { name: "inside the window", now: INSIDE, prices: PROMO_PRICES, product: PRO_PRODUCT, promo: true },
  { name: "after ends_at", now: AFTER, prices: NORMAL_PRICES, product: PRO_PRODUCT_NORMAL, promo: false },
  { name: "deactivated in the admin", now: INSIDE, prices: NORMAL_PRICES, product: PRO_PRODUCT_NORMAL, promo: false },
  {
    name: "page left open when the countdown reaches zero",
    now: END,
    prices: LIVE_EXPIRED,
    product: expireProduct(PRO_PRODUCT, END),
    promo: false,
  },
];

it("the live-expired data is exactly what the store computes at ends_at", () => {
  expect(expirePackPrice({ list: 8500, amount: 6375, promotion: BLACK_FRIDAY }, END)).toEqual(
    (LIVE_EXPIRED.pro as { price: unknown }).price,
  );
  expect(expireProduct(PRO_PRODUCT, END)).toEqual(PRO_PRODUCT_NORMAL);
});

const html = (node: React.ReactElement) => renderToStaticMarkup(node);
const text = (markup: string) =>
  markup.replace(/<[^>]+>/g, " ").replace(/&#x27;|&#39;/g, "'").replace(/&amp;/g, "&").replace(/[ \t\r\n]+/g, " ");

function checkoutProduct(product: ProductInfo): CheckoutProduct {
  return {
    slug: product.slug,
    label: product.label,
    displayAmount: formatAmountMad(product.amount_mad),
    pricing: {
      amount: product.amount_mad,
      list: product.list_amount_mad,
      discount: product.discount_mad,
      promotion: product.promotion,
    },
    codeMode: "optional",
  };
}

/** Tout l'inventaire, rendu comme sur le site (paymentLive true). */
function renderInventory(state: State): Record<string, string> {
  const promo = bimPromoState(state.prices, state.now);
  return {
    "site-wide announcement bar": html(<PromoAnnouncementBarView promo={promo} onDismiss={() => undefined} />),
    "red tarifs banner + countdown": html(<TarifsPromoBannerView promo={promo} now={state.now} />),
    "tarifs cards (wrap, bow, badge, struck price, promo price, offer end, countdown)": html(
      <BimPricingCardsView prices={state.prices} now={state.now} />,
    ),
    "catalogue card corner + bow": html(<BimPromoCornerView promo={promo} />),
    "hero button bow": html(<HeroPromoBowView promo={promo} />),
    "hero note": html(<HeroPromoNoteView promo={promo} />),
    "mobile sticky CTA": html(<StickyPromoCtaView promo={promo} visible />),
    "formation page tarifs teaser": html(<BimTarifsTeaserView prices={state.prices} />),
    "checkout summary": html(<CheckoutForm product={checkoutProduct(state.product)} />),
  };
}

/** Traces Black Friday possibles dans le HTML rendu. */
const PROMO_MARKERS: Array<[string, (markup: string) => boolean]> = [
  ["label « Black Friday »", (m) => text(m).includes("Black Friday")],
  ["percentage −25", (m) => text(m).includes("−25")],
  ["promo price 6 375 / 3 750", (m) => /6.375|3.750/.test(text(m))],
  ["struck-through price", (m) => m.includes("<s>") || m.includes("line-through")],
  ["gift wrap / bow", (m) => m.includes("data-gift-wrap") || m.includes("wl-bow")],
  ["offer end line", (m) => text(m).includes("Offre valable")],
  ["countdown", (m) => /se termine dans/i.test(text(m))],
  ["discount line", (m) => text(m).includes("Réduction")],
];

describe.each(STATES)("$name", (state) => {
  const rendered = renderInventory(state);

  if (state.promo) {
    it.each(Object.keys(rendered))("%s → shows the promotion", (element) => {
      const markup = rendered[element];
      expect(text(markup)).toMatch(/Black Friday|−25/);
    });

    it("tarifs cards: badge, struck price, promo price, offer end, countdown, two gift wraps", () => {
      const cards = rendered["tarifs cards (wrap, bow, badge, struck price, promo price, offer end, countdown)"];
      expect(cards.match(/data-gift-wrap="lg"/g)).toHaveLength(2);
      expect(cards.match(/data-bow=""/g)).toHaveLength(2);
      expect(text(cards)).toMatch(/6.375/);
      expect(text(cards)).toMatch(/3.750/);
      expect(cards).toContain("<s>");
      expect(text(cards)).toContain("Offre valable jusqu'au lundi 30 novembre 2026 à 23h59");
      expect(text(cards)).toContain("Se termine dans");
    });

    it("checkout summary: catalogue price struck, discount line, total, offer end", () => {
      const checkout = text(rendered["checkout summary"]);
      expect(checkout).toContain("Réduction");
      expect(checkout).toContain("Black Friday −25");
      expect(checkout).toMatch(/Total 6.375,00/);
      expect(checkout).toContain("Offre valable jusqu'au");
    });
  } else {
    it.each(Object.keys(rendered))("%s → no Black Friday trace at all", (element) => {
      const markup = rendered[element];
      const found = PROMO_MARKERS.filter(([, test]) => test(markup)).map(([name]) => name);
      expect(found).toEqual([]);
    });

    it("tarifs cards and checkout show the normal prices", () => {
      const cards = text(rendered["tarifs cards (wrap, bow, badge, struck price, promo price, offer end, countdown)"]);
      expect(cards).toMatch(/8.500 MAD TTC/);
      expect(cards).toMatch(/5.000 MAD TTC/);
      expect(text(rendered["checkout summary"])).toMatch(/Payer 8.500,00/);
    });
  }

  it("checkout always posts the confirmed amount field (checked by /cmi/init)", () => {
    expect(rendered["checkout summary"]).toContain('name="expected_amount_mad"');
  });
});
