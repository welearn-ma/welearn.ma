import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { BimPricingCardsView } from "@/features/payments/BimPricingCards";
import { BimTarifsTeaser } from "@/features/payments/BimTarifsTeaser";
import { FormationDetailHero } from "@/features/formations/sections/FormationDetailHero";
import type { ProductInfo } from "@/lib/api/payments";
import { heroPrimaryHref, toPackPrice } from "@/lib/payments/tarifs";
import type { PackPriceState } from "@/features/payments/useBimPackPrices";

/*
 * Rendu HTML des cartes tarifs à partir de réponses au format exact de
 * GET /api/payments/products/:slug. Montants volontairement INHABITUELS
 * (9 100 / 6 825 / 4 600 / 3 450) : ils ne peuvent venir que des données
 * de l'API, jamais d'un montant codé en dur.
 */

const NNBSP = " "; // séparateur de milliers d'Intl fr-FR
const NOW = new Date("2026-11-28T10:00:00.000Z").getTime();
const BLACK_FRIDAY = { label: "Black Friday", percent_off: 25, ends_at: "2026-12-01T00:00:00+00:00" };

function product(overrides: Partial<ProductInfo> & Pick<ProductInfo, "slug">): ProductInfo {
  return {
    label: overrides.slug,
    amount_mad: 0,
    list_amount_mad: 0,
    discount_mad: 0,
    requires_student_code: false,
    promotion: null,
    ...overrides,
  };
}

const ready = (info: ProductInfo): PackPriceState => ({ kind: "ready", price: toPackPrice(info) });

const NORMAL = {
  pro: ready(product({ slug: "bim-foundations-pro", amount_mad: 9100, list_amount_mad: 9100 })),
  student: ready(
    product({ slug: "bim-foundations-etudiant", amount_mad: 4600, list_amount_mad: 4600, requires_student_code: true }),
  ),
};

const PROMO = {
  pro: ready(
    product({
      slug: "bim-foundations-pro",
      amount_mad: 6825,
      list_amount_mad: 9100,
      discount_mad: 2275,
      promotion: BLACK_FRIDAY,
    }),
  ),
  student: ready(
    product({
      slug: "bim-foundations-etudiant",
      amount_mad: 3450,
      list_amount_mad: 4600,
      discount_mad: 1150,
      requires_student_code: true,
      promotion: BLACK_FRIDAY,
    }),
  ),
};

const render = (prices: { pro: PackPriceState; student: PackPriceState }, now = NOW) =>
  renderToStaticMarkup(<BimPricingCardsView prices={prices} now={now} />);

/** Texte visible, balises retirées, entités courantes décodées. */
const visible = (html: string) =>
  html
    .replace(/<[^>]+>/g, " ")
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&amp;/g, "&")
    // Espaces ASCII seulement : \s engloberait les insécables (U+00A0, U+202F).
    .replace(/[ \t\r\n]+/g, " ");

describe("tarifs page cards: normal prices from the backend", () => {
  const html = render(NORMAL);
  const text = visible(html);

  it("shows each pack's catalogue price TTC from the API", () => {
    expect(text).toContain(`9${NNBSP}100 MAD TTC`);
    expect(text).toContain(`4${NNBSP}600 MAD TTC`);
  });

  it("no promotion: no struck price, no badge, no end date, no countdown", () => {
    expect(html).not.toContain("<s>");
    expect(text).not.toContain("Black Friday");
    expect(text).not.toContain("Offre valable");
    expect(text).not.toContain("Se termine dans");
  });

  it("Professionnels is the highlighted offer; Étudiants carries the proof note", () => {
    expect(text.match(/Recommandé/g)).toHaveLength(1);
    expect(text.indexOf("Recommandé")).toBeLessThan(text.indexOf("Pack Professionnels"));
    expect(text).toContain(
      "Le Pack Étudiants nécessite un code personnel, envoyé après validation de votre justificatif étudiant.",
    );
  });
});

describe("tarifs page cards: promo prices from the backend", () => {
  const html = render(PROMO);
  const text = visible(html);

  it("struck original price, promo price, badge and real end date on both cards", () => {
    expect(html).toContain(`<s>9${NNBSP}100 MAD TTC</s>`);
    expect(html).toContain(`<s>4${NNBSP}600 MAD TTC</s>`);
    expect(text).toContain(`6${NNBSP}825 MAD TTC`);
    expect(text).toContain(`3${NNBSP}450 MAD TTC`);
    expect(text.match(/Black Friday −25 %/g)).toHaveLength(2);
    expect(text.match(/Offre valable jusqu'au lundi 30 novembre 2026 à 23h59/g)).toHaveLength(2);
  });

  it("countdown to the real end date", () => {
    expect(text.match(/Se termine dans 2 j 14 h 00 min/g)).toHaveLength(2);
  });

  it("screen readers get the normal and promotional price labels", () => {
    expect(text).toContain("Prix normal :");
    expect(text).toContain("Prix Black Friday :");
  });

  it("after the end the backend sends promotion: null → back to normal, nothing to change in the page", () => {
    expect(visible(render(NORMAL, new Date("2026-12-01T00:00:01Z").getTime()))).not.toContain("Black Friday");
  });
});

describe("CTAs point to the existing checkout and student proof flow", () => {
  const html = render(PROMO);

  it("Pack Professionnels → « Payer en ligne » /paiement/?produit=bim-foundations-pro", () => {
    expect(html).toMatch(/<a[^>]*href="\/paiement\/\?produit=bim-foundations-pro"[^>]*>.*?Payer en ligne<\/a>/);
  });

  it("Pack Étudiants → justificatif, or checkout with the code /paiement/?produit=bim-foundations-etudiant", () => {
    expect(html).toMatch(
      /<a[^>]*href="\/etudiant\/justificatif\/\?formation=bim-foundations-professional"[^>]*>.*?Envoyer mon justificatif étudiant<\/a>/,
    );
    expect(html).toMatch(
      /<a[^>]*href="\/paiement\/\?produit=bim-foundations-etudiant"[^>]*>J(&#x27;|')ai déjà mon code : payer en ligne<\/a>/,
    );
  });

  it("CTAs stay usable while loading or if the API is unavailable, with no amount shown", () => {
    for (const kind of ["loading", "unavailable"] as const) {
      const state: PackPriceState = { kind };
      const markup = render({ pro: state, student: state });
      expect(markup).toContain('href="/paiement/?produit=bim-foundations-pro"');
      expect(markup).toContain('href="/paiement/?produit=bim-foundations-etudiant"');
      expect(visible(markup)).not.toMatch(/MAD/);
    }
  });
});

describe("hero button and formation page teaser", () => {
  const hero = (paymentLive: boolean) =>
    renderToStaticMarkup(
      <FormationDetailHero
        formationSlug="bim-foundations-professional"
        badges={[]}
        title="Certification BIM Foundations – Professional"
        subtitle=""
        partnerLine=""
        infoBanner={[]}
        heroImage=""
        ctaPrimary="S'inscrire à la prochaine session"
        ctaPrimaryHref={heroPrimaryHref("bim-foundations-professional", paymentLive)}
        ctaSecondary="Demander plus d'informations"
      />,
    );

  it("paymentLive on: « S'inscrire à la prochaine session » → the tarifs page", () => {
    expect(hero(true)).toMatch(
      /<a[^>]*href="\/formations\/bim-foundations-professional\/tarifs\/"[^>]*>S(&#x27;|')inscrire à la prochaine session/,
    );
  });

  it("paymentLive off: same button → the registration form, as before", () => {
    expect(hero(false)).toMatch(/<a[^>]*href="#registration-form"[^>]*>S(&#x27;|')inscrire à la prochaine session/);
  });

  it("the registration form stays reachable from the hero in both cases (secondary button)", () => {
    for (const live of [true, false]) {
      expect(hero(live)).toMatch(/<a[^>]*href="#registration-form"[^>]*>Demander plus d(&#x27;|')informations<\/a>/);
    }
  });

  it("teaser links to the tarifs page, with no amount in the static HTML", () => {
    const teaser = renderToStaticMarkup(<BimTarifsTeaser />);
    expect(teaser).toContain('href="/formations/bim-foundations-professional/tarifs/"');
    expect(teaser).toContain('id="tarifs"');
    expect(visible(teaser)).not.toMatch(/MAD/);
  });
});
