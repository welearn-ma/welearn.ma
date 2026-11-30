import { describe, expect, it } from "vitest";
import {
  bimPromoState,
  formatOfferEndShort,
  formatPromotionPercent,
  promotionScreenReaderText,
  type BimPackPrices,
} from "@/lib/payments/bim-promo";

const BLACK_FRIDAY = { label: "Black Friday", percent_off: 25, ends_at: "2026-12-01T00:00:00+00:00" };
const DURING = new Date("2026-11-28T10:00:00Z").getTime();
const AFTER = new Date("2026-12-01T00:00:00Z").getTime();

const ready = (list: number, amount: number, promotion: typeof BLACK_FRIDAY | null) =>
  ({ kind: "ready", price: { list, amount, promotion } }) as const;

const PROMO: BimPackPrices = {
  pro: ready(8500, 6375, BLACK_FRIDAY),
  student: ready(5000, 3750, BLACK_FRIDAY),
};
const NO_PROMO: BimPackPrices = { pro: ready(8500, 8500, null), student: ready(5000, 5000, null) };

describe("bimPromoState (visibility rule of every Black Friday visual)", () => {
  it("active: percentage and end from the data, cheapest pack for « dès … »", () => {
    expect(bimPromoState(PROMO, DURING)).toEqual({
      kind: "active",
      promotion: BLACK_FRIDAY,
      lowest: { amount: 3750, list: 5000 },
    });
  });

  it("inactive or deactivated (backend sends promotion: null) → none", () => {
    expect(bimPromoState(NO_PROMO, DURING)).toEqual({ kind: "none" });
  });

  it("expired at the exact end, even before the API is read again → none", () => {
    expect(bimPromoState(PROMO, AFTER)).toEqual({ kind: "none" });
    expect(bimPromoState(PROMO, AFTER - 1).kind).toBe("active");
  });

  it("a promotion that does not lower the price is not shown", () => {
    expect(bimPromoState({ pro: ready(8500, 8500, BLACK_FRIDAY), student: ready(5000, 5000, BLACK_FRIDAY) }, DURING)).toEqual({
      kind: "none",
    });
  });

  it("still loading → loading (nothing shown, no flash); API down → none", () => {
    expect(bimPromoState({ pro: { kind: "loading" }, student: ready(5000, 3750, BLACK_FRIDAY) }, DURING)).toEqual({
      kind: "loading",
    });
    expect(bimPromoState({ pro: { kind: "unavailable" }, student: { kind: "unavailable" } }, DURING)).toEqual({
      kind: "none",
    });
  });

  it("only one pack on promotion → that pack is « dès »", () => {
    const state = bimPromoState({ pro: ready(8500, 6375, BLACK_FRIDAY), student: ready(5000, 5000, null) }, DURING);
    expect(state).toMatchObject({ kind: "active", lowest: { amount: 6375, list: 8500 } });
  });
});

describe("Black Friday texts (French typography)", () => {
  it("« −25 % » with U+2212 and a narrow no-break space U+202F before %", () => {
    expect(formatPromotionPercent(BLACK_FRIDAY)).toBe("−25 %");
    expect(formatPromotionPercent({ percent_off: 12.5 })).toBe("−12,5 %");
  });

  it("short end date in Casablanca time, last included minute", () => {
    expect(formatOfferEndShort(BLACK_FRIDAY.ends_at)).toBe("lundi 30/11 à 23h59");
    expect(formatOfferEndShort(BLACK_FRIDAY.ends_at, { time: false })).toBe("lundi 30/11");
    expect(formatOfferEndShort("nope")).toBeNull();
  });

  it("real text for screen readers next to the decorative visuals", () => {
    expect(promotionScreenReaderText(BLACK_FRIDAY)).toBe(
      "Promotion Black Friday : −25 % jusqu'au lundi 30 novembre 2026 à 23h59",
    );
  });
});
