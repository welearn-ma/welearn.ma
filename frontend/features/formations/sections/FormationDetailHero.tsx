import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import type { InfoBannerItem } from "@/types/formation-page";
import { BrochureCta } from "@/features/formations/brochure/BrochureCta";

const BROCHURE_CTA_LABEL = "Télécharger la brochure";

const primaryCtaClass =
  "relative inline-flex items-center rounded-lg bg-wl-orange px-6 py-3 font-semibold text-white hover:bg-wl-orange-dark transition-colors";

const secondaryCtaClass =
  "inline-flex items-center rounded-lg border border-white/40 bg-transparent px-6 py-3 font-semibold text-white hover:bg-white/10 transition-colors";

type Props = {
  formationSlug?: string;
  hasBrochure?: boolean;
  badges: string[];
  title: string;
  subtitle: string;
  partnerLine: string;
  infoBanner: InfoBannerItem[];
  heroImage: string;
  ctaPrimary: string;
  /**
   * Cible du bouton principal : le formulaire d'inscription par défaut, la
   * page tarifs quand le paiement en ligne est ouvert (lib/payments/tarifs).
   */
  ctaPrimaryHref?: string;
  /** id du bouton principal (observé par la barre d'action mobile). */
  ctaPrimaryId?: string;
  /** Décor posé sur le bouton principal (nœud Black Friday). */
  ctaPrimaryAdornment?: ReactNode;
  /** Ligne sous les boutons (note de promotion). */
  afterCtas?: ReactNode;
  ctaSecondary: string;
};

export function FormationDetailHero({
  formationSlug,
  hasBrochure,
  badges,
  title,
  subtitle,
  partnerLine,
  infoBanner,
  heroImage,
  ctaPrimary,
  ctaPrimaryHref = "#registration-form",
  ctaPrimaryId,
  ctaPrimaryAdornment,
  afterCtas,
  ctaSecondary,
}: Props) {
  return (
    <section className="relative min-h-screen flex items-center justify-center overflow-hidden">
      {heroImage && <Image src={heroImage} alt="" fill className="object-cover" priority />}
      <div className="absolute inset-0 bg-wl-blue/75" />

      <div className="relative z-10 mx-auto max-w-[1200px] px-6 py-32 text-center">
        <div className="flex flex-wrap justify-center gap-2 mb-6">
          {badges.map((badge) => (
            <span
              key={badge}
              className="rounded-full bg-white px-4 py-1 text-sm font-semibold text-wl-text"
            >
              {badge}
            </span>
          ))}
        </div>

        <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-white mb-4">
          {title}
        </h1>
        <p className="text-lg md:text-xl text-white/75 max-w-3xl mx-auto mb-3">
          {subtitle}
        </p>
        <p className="text-sm text-white/60 mb-8">{partnerLine}</p>

        <div className="bg-white/10 backdrop-blur rounded-xl px-6 py-4 inline-flex flex-wrap justify-center gap-6 md:gap-10 mb-8">
          {infoBanner.map((item) => (
            <div key={item.label} className="flex items-center gap-2 text-white">
              <item.icon className="h-5 w-5 text-white/80" />
              <div className="text-left">
                <p className="font-semibold text-sm">{item.value}</p>
                <p className="text-xs text-white/60">{item.label}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap justify-center gap-4">
          {ctaPrimaryHref.startsWith("/") ? (
            <Link id={ctaPrimaryId} href={ctaPrimaryHref} className={primaryCtaClass}>
              {ctaPrimary}
              <ChevronRight className="ml-1 h-4 w-4" aria-hidden="true" />
              {ctaPrimaryAdornment}
            </Link>
          ) : (
            <a id={ctaPrimaryId} href={ctaPrimaryHref} className={primaryCtaClass}>
              {ctaPrimary}
              <ChevronRight className="ml-1 h-4 w-4" aria-hidden="true" />
              {ctaPrimaryAdornment}
            </a>
          )}
          {hasBrochure && formationSlug ? (
            <BrochureCta
              formationSlug={formationSlug}
              formationTitle={title}
              label={ctaSecondary}
              className={secondaryCtaClass}
            />
          ) : ctaSecondary === BROCHURE_CTA_LABEL ? null : (
            <a href="#registration-form" className={secondaryCtaClass}>
              {ctaSecondary}
            </a>
          )}
        </div>
        {afterCtas}
      </div>
    </section>
  );
}
