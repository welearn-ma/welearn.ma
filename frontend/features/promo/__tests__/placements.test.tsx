import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { FormationDetailHero } from "@/features/formations/sections/FormationDetailHero";
import { BimPricingCardsView } from "@/features/payments/BimPricingCards";
import {
  BimPromoCornerView,
  gatePromotion,
  HeroPromoBowView,
  HeroPromoNoteView,
  TarifsPromoBannerView,
} from "@/features/promo/BimPromoPlacements";
import { GiftWrap } from "@/features/promo/GiftWrap";
import {
  announcementBarAllowed,
  PromoAnnouncementBarView,
  StickyPromoCtaView,
} from "@/features/promo/PromoBars";
import { bimPromoState, type BimPackPrices, type BimPromoState } from "@/lib/payments/bim-promo";

/*
 * Chaque placement du visuel Black Friday : affiché quand la promotion est
 * active, absent quand elle est inactive, terminée ou en cours de
 * chargement. Les états viennent de bimPromoState (même chemin que le site).
 */

const NNBSP = " ";
const BLACK_FRIDAY = { label: "Black Friday", percent_off: 25, ends_at: "2026-12-01T00:00:00+00:00" };
const DURING = new Date("2026-11-28T10:00:00Z").getTime();
const AFTER = new Date("2026-12-01T00:00:01Z").getTime();

const ready = (list: number, amount: number, promotion: typeof BLACK_FRIDAY | null) =>
  ({ kind: "ready", price: { list, amount, promotion } }) as const;
const PROMO_PRICES: BimPackPrices = {
  pro: ready(8500, 6375, BLACK_FRIDAY),
  student: ready(5000, 3750, BLACK_FRIDAY),
};
const NORMAL_PRICES: BimPackPrices = { pro: ready(8500, 8500, null), student: ready(5000, 5000, null) };

const ACTIVE = bimPromoState(PROMO_PRICES, DURING);
const INACTIVE = bimPromoState(NORMAL_PRICES, DURING);
const EXPIRED = bimPromoState(PROMO_PRICES, AFTER);
const LOADING: BimPromoState = { kind: "loading" };
const HIDDEN: Array<[string, BimPromoState]> = [
  ["inactive", INACTIVE],
  ["expired", EXPIRED],
  ["loading", LOADING],
];

const html = (node: React.ReactElement) => renderToStaticMarkup(node);
/** Texte visible, balises retirées (espaces ASCII seulement, insécables conservés). */
const text = (markup: string) =>
  markup.replace(/<[^>]+>/g, " ").replace(/&#x27;|&#39;/g, "'").replace(/&amp;/g, "&").replace(/[ \t\r\n]+/g, " ");

it("test states are what the site computes", () => {
  expect(ACTIVE.kind).toBe("active");
  expect(INACTIVE.kind).toBe("none");
  expect(EXPIRED.kind).toBe("none");
});

describe("GiftWrap component (decorative, never blocks clicks)", () => {
  it.each([
    ["lg", "Black Friday −25 %"],
    ["md", "−25 %"],
    ["sm", "−25 %"],
  ] as const)("%s: aria-hidden visual, pointer-events-none, tag « %s »", (size, tag) => {
    const markup = html(
      <GiftWrap size={size} percentLabel={`−25${NNBSP}%`} promotionLabel="Black Friday" />,
    );
    expect(markup).toContain(`aria-hidden="true" data-gift-wrap="${size}"`);
    expect(markup).toContain("pointer-events-none");
    expect(text(markup)).toContain(tag);
  });

  it("real text for screen readers when asked, outside the hidden visual", () => {
    const markup = html(<GiftWrap size="md" percentLabel="x" srText="Promotion Black Friday" />);
    expect(markup.indexOf('<span class="sr-only">Promotion Black Friday</span>')).toBe(0);
  });
});

describe("placement 1: formation card in the catalogue (md corner)", () => {
  it("active → md ribbon + real promo text", () => {
    const markup = html(<BimPromoCornerView promo={ACTIVE} />);
    expect(markup).toContain('data-gift-wrap="md"');
    expect(text(markup)).toContain(`Promotion Black Friday : −25${NNBSP}% jusqu'au lundi 30 novembre 2026 à 23h59`);
  });

  it.each(HIDDEN)("%s → nothing", (_label, promo) => {
    expect(html(<BimPromoCornerView promo={promo} />)).toBe("");
  });
});

describe("placement 2: formation hero (sm bow on the button + note)", () => {
  const hero = (promo: BimPromoState) =>
    html(
      <FormationDetailHero
        formationSlug="bim-foundations-professional"
        badges={[]}
        title="Certification BIM Foundations – Professional"
        subtitle=""
        partnerLine=""
        infoBanner={[]}
        heroImage=""
        ctaPrimary="S'inscrire à la prochaine session"
        ctaPrimaryHref="/formations/bim-foundations-professional/tarifs/"
        ctaPrimaryId="hero-primary-cta"
        ctaPrimaryAdornment={<HeroPromoBowView promo={promo} />}
        afterCtas={<HeroPromoNoteView promo={promo} />}
        ctaSecondary="Demander plus d'informations"
      />,
    );

  it("active → bow inside the primary button, label intact, note under the buttons", () => {
    const markup = hero(ACTIVE);
    expect(markup).toMatch(
      /<a id="hero-primary-cta"[^>]*href="\/formations\/bim-foundations-professional\/tarifs\/"[^>]*>S(&#x27;|')inscrire à la prochaine session.*?data-gift-wrap="sm".*?<\/a>/,
    );
    expect(text(markup)).toContain(`Black Friday : −25${NNBSP}% jusqu'au lundi 30/11 à 23h59`);
  });

  it.each(HIDDEN)("%s → no bow, no note text, and no space left (note is out of the flow)", (_label, promo) => {
    const markup = hero(promo);
    expect(markup).not.toContain("data-gift-wrap");
    expect(text(markup)).not.toContain("Black Friday");
    expect(markup).toContain('<div class="relative h-0"></div>');
  });
});

describe("placement 3: tarifs page (lg on both cards + red top banner)", () => {
  it("active → lg gift wrap on both cards, bigger corner on Professionnels", () => {
    const markup = html(<BimPricingCardsView prices={PROMO_PRICES} now={DURING} />);
    expect(markup.match(/data-gift-wrap="lg"/g)).toHaveLength(2);
    const sizes = [...markup.matchAll(/style="width:(\d+)px;height:\d+px;border-top-right-radius/g)].map((m) => +m[1]);
    expect(sizes[0]).toBeGreaterThan(sizes[1]);
  });

  it("inactive → no gift wrap; expired (page still open past the end) → no gift wrap", () => {
    expect(html(<BimPricingCardsView prices={NORMAL_PRICES} now={DURING} />)).not.toContain("data-gift-wrap");
    expect(html(<BimPricingCardsView prices={PROMO_PRICES} now={AFTER} />)).not.toContain("data-gift-wrap");
  });

  it("red banner when active, with the real end date", () => {
    const markup = html(<TarifsPromoBannerView promo={ACTIVE} now={DURING} />);
    expect(markup).toContain("background-color:#B91C1C");
    expect(text(markup)).toContain(`Black Friday : −25${NNBSP}% sur la certification BIM Foundations – Professional`);
    expect(text(markup)).toContain("jusqu'au lundi 30 novembre 2026 à 23h59");
  });

  it.each(HIDDEN)("%s → no red banner; empty slot, sized only by the promo hint (promo-hint.ts)", (_label, promo) => {
    const markup = html(<TarifsPromoBannerView promo={promo} now={DURING} />);
    expect(markup).not.toContain("B91C1C");
    expect(markup).toBe('<div class="wl-promo-banner-slot bg-wl-gray-light"></div>');
  });
});

describe("placement 4: site-wide announcement bar", () => {
  it("active → text from the data, link to the tarifs page, dismiss button", () => {
    const markup = html(<PromoAnnouncementBarView promo={ACTIVE} onDismiss={() => undefined} />);
    expect(text(markup)).toContain(`Black Friday : −25${NNBSP}% sur la certification BIM Foundations jusqu'au lundi 30/11`);
    expect(markup).toContain('href="/formations/bim-foundations-professional/tarifs/"');
    expect(markup).toContain('aria-label="Fermer l&#x27;annonce"');
  });

  it.each(HIDDEN)("%s → nothing", (_label, promo) => {
    expect(html(<PromoAnnouncementBarView promo={promo} onDismiss={() => undefined} />)).toBe("");
  });

  it.each([
    ["/", true],
    ["/formations/bim-foundations-professional/", true],
    ["/formations/certifiantes/", true],
    ["/paiement/", false],
    ["/paiement", false],
    ["/paiement/succes/", false],
    ["/paiement/echec/", false],
    ["/paiement/test/", false],
    ["/formations/bim-foundations-professional/tarifs/", false],
    ["/formations/bim-foundations-professional/tarifs", false],
  ])("%s → allowed: %s", (pathname, allowed) => {
    expect(announcementBarAllowed(pathname)).toBe(allowed);
  });
});

describe("placement 5: mobile sticky CTA on the formation page", () => {
  it("active → « dès » promo price, struck original price, mini bow, link to tarifs", () => {
    const markup = html(<StickyPromoCtaView promo={ACTIVE} visible />);
    expect(text(markup)).toContain(`dès 3${NNBSP}750 MAD TTC`);
    expect(markup).toContain(`<s>5${NNBSP}000 MAD TTC</s>`);
    expect(markup).toContain('href="/formations/bim-foundations-professional/tarifs/"');
    expect(markup).toContain("md:hidden");
  });

  it("not yet scrolled past the hero → rendered but hidden and out of the tab order", () => {
    const markup = html(<StickyPromoCtaView promo={ACTIVE} visible={false} />);
    expect(markup).toContain("invisible translate-y-full");
    expect(markup).toContain('tabindex="-1"');
  });

  it.each(HIDDEN)("%s → nothing", (_label, promo) => {
    expect(html(<StickyPromoCtaView promo={promo} visible />)).toBe("");
  });
});

describe("paymentLive gate (all placements)", () => {
  it("paymentLive false → treated as no promotion; true → unchanged", () => {
    expect(gatePromotion(ACTIVE, false)).toEqual({ kind: "none" });
    expect(gatePromotion(ACTIVE, true)).toBe(ACTIVE);
  });
});
