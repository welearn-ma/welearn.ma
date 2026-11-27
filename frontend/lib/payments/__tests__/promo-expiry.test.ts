import { describe, expect, it } from "vitest";
import type { ProductInfo } from "@/lib/api/payments";
import {
  expirePackPrice,
  expireProduct,
  formatExpectedAmount,
  priceChangedMessage,
  pricingChanged,
  promotionEnded,
} from "@/lib/payments/promo-expiry";
import { formatAmountMad } from "@/lib/payments/format";

const BLACK_FRIDAY = { label: "Black Friday", percent_off: 25, ends_at: "2026-12-01T00:00:00+00:00" };
const END = new Date("2026-12-01T00:00:00Z").getTime();

const PRO_PROMO: ProductInfo = {
  slug: "bim-foundations-pro",
  label: "BIM Foundations Professional — Pack Professionnels",
  amount_mad: 6375,
  list_amount_mad: 8500,
  discount_mad: 2125,
  requires_student_code: false,
  promotion: BLACK_FRIDAY,
};
const PRO_NORMAL: ProductInfo = { ...PRO_PROMO, amount_mad: 8500, discount_mad: 0, promotion: null };

describe("end of a promotion in the browser (ends_at excluded)", () => {
  it("running until the last millisecond, ended at ends_at", () => {
    expect(promotionEnded(BLACK_FRIDAY, END - 1)).toBe(false);
    expect(promotionEnded(BLACK_FRIDAY, END)).toBe(true);
    expect(promotionEnded(null, END)).toBe(false);
    expect(promotionEnded({ ...BLACK_FRIDAY, ends_at: "nope" }, 0)).toBe(true);
  });

  it("pack price: catalogue price, no promotion, once ended; same object before", () => {
    const price = { list: 8500, amount: 6375, promotion: BLACK_FRIDAY };
    expect(expirePackPrice(price, END - 1)).toBe(price);
    expect(expirePackPrice(price, END)).toEqual({ list: 8500, amount: 8500, promotion: null });
  });

  it("checkout product: amount = list, discount 0, promotion null, once ended", () => {
    expect(expireProduct(PRO_PROMO, END - 1)).toBe(PRO_PROMO);
    expect(expireProduct(PRO_PROMO, END)).toEqual(PRO_NORMAL);
  });
});

describe("price check just before redirecting to CMI", () => {
  const displayed = { amount: 6375, list: 8500, promotion: BLACK_FRIDAY };

  it("same price → no change; promotion ended or deactivated → changed", () => {
    expect(pricingChanged(displayed, PRO_PROMO)).toBe(false);
    expect(pricingChanged(displayed, PRO_NORMAL)).toBe(true);
  });

  it("clear French notice with the new amount, asking to confirm again", () => {
    expect(priceChangedMessage(displayed, PRO_NORMAL)).toBe(
      `L'offre Black Friday est terminée : le prix est maintenant de ${formatAmountMad(8500)} TTC (au lieu de ${formatAmountMad(6375)} TTC). ` +
        "Aucun paiement n'a été effectué. Vérifiez le récapitulatif, puis cliquez de nouveau sur « Payer » pour confirmer.",
    );
    expect(priceChangedMessage({ amount: 8500, list: 8500, promotion: null }, PRO_PROMO)).toMatch(
      /^Le prix de cette offre a changé : il est maintenant de 6.375,00.MAD TTC \(au lieu de 8.500,00.MAD TTC\)\./,
    );
  });

  it("confirmed amount posted to /cmi/init with 2 decimals", () => {
    expect(formatExpectedAmount(6375)).toBe("6375.00");
    expect(formatExpectedAmount(7.5)).toBe("7.50");
  });
});
