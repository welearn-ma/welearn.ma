import { describe, expect, it } from "vitest";
import { getFormationBySlug } from "@/data/formations";
import { BIM_FOUNDATIONS_PACKS, BIM_FOUNDATIONS_TARIFS } from "@/data/payment";
import {
  displayedPromotion,
  formatCountdown,
  heroPrimaryHref,
  registrationFormPath,
  tarifsPath,
} from "@/lib/payments/tarifs";

const BIM = BIM_FOUNDATIONS_PACKS.pageSlug;

describe("hero main button target", () => {
  it("paymentLive on: BIM Foundations → its tarifs page (trailing slash, static export)", () => {
    expect(heroPrimaryHref(BIM, true)).toBe("/formations/bim-foundations-professional/tarifs/");
  });

  it("paymentLive off: unchanged, the registration form anchor", () => {
    expect(heroPrimaryHref(BIM, false)).toBe("#registration-form");
  });

  it("other formations: always the registration form anchor", () => {
    expect(heroPrimaryHref("mastere-bim", true)).toBe("#registration-form");
    expect(heroPrimaryHref("mastere-bim", false)).toBe("#registration-form");
  });

  it("hero label is the existing one, without typo", () => {
    expect(getFormationBySlug(BIM)?.ctaPrimary).toBe("S'inscrire à la prochaine session");
  });
});

describe("paths", () => {
  it("tarifs page and registration form on the formation page", () => {
    expect(tarifsPath(BIM)).toBe("/formations/bim-foundations-professional/tarifs/");
    expect(registrationFormPath(BIM)).toBe("/formations/bim-foundations-professional/#registration-form");
  });
});

describe("countdown to the real end date", () => {
  const END = "2026-12-01T00:00:00.000Z";
  const at = (iso: string) => new Date(iso).getTime();

  it.each([
    ["2026-11-28T10:00:00.000Z", "2 j 14 h 00 min"],
    ["2026-11-30T21:55:30.000Z", "02 h 04 min"],
    ["2026-11-30T23:45:00.000Z", "15 min"],
    ["2026-11-30T23:59:30.000Z", "moins d'une minute"],
  ])("%s → %s", (now, expected) => {
    expect(formatCountdown(END, at(now))).toBe(expected);
  });

  it("ended or unreadable → nothing", () => {
    expect(formatCountdown(END, at(END))).toBeNull();
    expect(formatCountdown("nope", at("2026-11-28T10:00:00.000Z"))).toBeNull();
  });
});

describe("promotion display", () => {
  const promotion = { label: "Black Friday", percent_off: 25, ends_at: "2026-12-01T00:00:00.000Z" };

  it("shown only when it really lowers the price", () => {
    expect(displayedPromotion({ list: 8500, amount: 6375, promotion })).toEqual(promotion);
    expect(displayedPromotion({ list: 8500, amount: 8500, promotion })).toBeNull();
    expect(displayedPromotion({ list: 8500, amount: 8500, promotion: null })).toBeNull();
  });
});

describe("card content comes from the formation page data (nothing invented)", () => {
  const formation = getFormationBySlug(BIM)!;
  const text = BIM_FOUNDATIONS_TARIFS.inclusions.join("\n");
  const banner = (label: string) => formation.infoBanner.find((item) => item.label === label)?.value;
  const teaching = (title: string) => formation.teaching.find((card) => card.title === title);

  it("duration and format", () => {
    expect(banner("Volume")).toBe("21 heures");
    expect(banner("Format")).toBe("E-learning");
    expect(teaching("Durée")?.text).toBe("21 heures réparties sur 1 mois, à votre rythme.");
    expect(text).toContain("e-learning : 21 heures réparties sur 1 mois, à votre rythme");
  });

  it("modules and their topics", () => {
    expect(formation.modules).toHaveLength(5);
    expect(text).toContain("5 modules");
    const descriptions = formation.modules.map((module) => module.description).join(" ");
    for (const topic of ["ISO 19650", "IFC", "BCF", "bSDD"]) {
      expect(descriptions).toContain(topic);
    }
    expect(formation.modules.map((module) => module.title)).toContain("Mise en place d'un projet sous BIM");
  });

  it("teaching approach, online access and certification", () => {
    const items = teaching("Approche pédagogique")?.items ?? [];
    expect(items).toEqual(expect.arrayContaining(["Cours interactifs", "Ressources", "Simulation d'examen"]));
    expect(items.some((item) => item.startsWith("Quiz"))).toBe(true);
    expect(banner("Lieu")).toBe("En ligne 24h/24");
    expect(text).toContain("24h/24");
    expect(formation.certification?.text).toContain("BIM Foundations – Professional délivré par buildingSMART International");
    expect(text).toContain("BIM Foundations – Professional de buildingSMART International");
  });

  it("no amount anywhere in the static pack data (prices only from the API)", () => {
    const serialized = JSON.stringify({ BIM_FOUNDATIONS_PACKS, BIM_FOUNDATIONS_TARIFS }).replace(
      "ISO 19650",
      "",
    );
    expect(serialized).not.toMatch(/MAD|amount/i);
    // Ni « 8500 » ni « 8 500 » (espaces, insécables compris).
    expect(serialized).not.toMatch(/\d{4,}|\d[\s  ]\d{3}/);
  });
});
