import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  FormationDetailHero,
  FormationAudience,
  FormationWhy,
  FormationObjectives,
  FormationProgram,
  FormationExpedition,
  FormationTeaching,
  FormationInscription,
  FormationTestimonials,
} from "@/features/formations/sections";
import { RegistrationForm } from "@/features/formations/RegistrationForm";
import { getFormationBySlug, getAllFormationSlugs } from "@/data/formations";
import { paymentLive } from "@/config/site";
import { BimTarifsTeaser } from "@/features/payments/BimTarifsTeaser";
import { hasTarifsPage, heroPrimaryHref } from "@/lib/payments/tarifs";
import { HeroPromoBow, HeroPromoNote } from "@/features/promo/BimPromoPlacements";
import { StickyPromoCta } from "@/features/promo/PromoBars";

/** Bouton principal du hero, observé par la barre d'action mobile. */
const HERO_PRIMARY_CTA_ID = "hero-primary-cta";

type PageProps = {
  params: Promise<{ slug: string }>;
};

export function generateStaticParams() {
  return getAllFormationSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const formation = getFormationBySlug(slug);

  if (!formation) {
    return { title: "Formation introuvable | Welearn" };
  }

  return {
    title: formation.seo.title,
    description: formation.seo.description,
    keywords: formation.seo.keywords,
  };
}

export default async function FormationDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const formation = getFormationBySlug(slug);

  if (!formation) {
    notFound();
  }

  // Visuels Black Friday (affichés seulement si la promotion est en cours).
  const promoPlacements = paymentLive && hasTarifsPage(formation.slug);

  return (
    <>
      <FormationDetailHero
        formationSlug={formation.slug}
        hasBrochure={formation.hasBrochure}
        badges={formation.badges}
        title={formation.title}
        subtitle={formation.subtitle}
        partnerLine={formation.partnerLine}
        infoBanner={formation.infoBanner}
        heroImage={formation.heroImage}
        ctaPrimary={formation.ctaPrimary}
        ctaPrimaryHref={heroPrimaryHref(formation.slug, paymentLive)}
        ctaPrimaryId={promoPlacements ? HERO_PRIMARY_CTA_ID : undefined}
        ctaPrimaryAdornment={promoPlacements ? <HeroPromoBow /> : null}
        afterCtas={promoPlacements ? <HeroPromoNote /> : null}
        ctaSecondary={formation.ctaSecondary}
      />
      <FormationAudience
        profiles={formation.profiles}
        prerequisites={formation.prerequisites}
      />
      <FormationWhy text={formation.pourquoi} />
      <FormationObjectives objectives={formation.objectives} />
      <FormationProgram
        moduleLabel={formation.moduleLabel}
        modules={formation.modules}
        finalBlocks={formation.finalBlocks}
        certification={formation.certification}
      />
      {formation.expedition && (
        <FormationExpedition expedition={formation.expedition} />
      )}
      <FormationTeaching cards={formation.teaching} />
      <FormationInscription
        steps={formation.steps}
        session={formation.session}
        ctaLabel={formation.ctaInscription}
      />
      <FormationTestimonials testimonials={formation.testimonials} />

      {/* Accroche vers la page tarifs : seulement quand le paiement est ouvert au public. */}
      {paymentLive && hasTarifsPage(formation.slug) ? <BimTarifsTeaser /> : null}

      {/* ── REGISTRATION FORM (do not modify) ── */}
      <section id="registration-form" className="bg-white py-20">
        <div className="mx-auto max-w-4xl px-6">
          <h2 className="mb-5 text-2xl font-bold text-wl-text">
            Demander une inscription
          </h2>
          <RegistrationForm
            formationSlug={formation.slug}
            formationTitle={formation.title}
          />
        </div>
      </section>

      {promoPlacements ? <StickyPromoCta targetId={HERO_PRIMARY_CTA_ID} /> : null}
    </>
  );
}
