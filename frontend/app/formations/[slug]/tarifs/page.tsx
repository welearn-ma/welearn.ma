import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarDays, ChevronLeft, ChevronDown } from "lucide-react";
import { PaymentSecurityLogos } from "@/components/payment-security-logos";
import { paymentLive } from "@/config/site";
import { getFormationBySlug } from "@/data/formations";
import { legalEntity } from "@/data/legal";
import { BIM_FOUNDATIONS_PACKS } from "@/data/payment";
import { BimPricingCards } from "@/features/payments/BimPricingCards";
import { TarifsPromoBanner } from "@/features/promo/BimPromoPlacements";
import {
  hasTarifsPage,
  registrationFormPath,
  tarifsPath,
} from "@/lib/payments/tarifs";

/**
 * Page tarifs /formations/<slug>/tarifs/ (BIM Foundations uniquement).
 * Comme l'ancien bloc Tarifs, elle n'existe que si paymentLive === true :
 * sinon, page introuvable (noindex) et aucun lien n'y mène (bouton du hero
 * inchangé, pas d'accroche Tarifs). Les prix sont lus à l'exécution via
 * l'API (BimPricingCards) : aucun montant dans le HTML statique.
 */

type PageProps = {
  params: Promise<{ slug: string }>;
};

export const dynamicParams = false;

/**
 * Image d'aperçu (Open Graph / Twitter) par formation. Contient les prix :
 * à régénérer après tout changement de prix ou promotion. Sans entrée,
 * aucune image (jamais de repli sur le logo).
 */
const OG_IMAGES: Record<string, string> = {
  "bim-foundations-professional": "/og/bim-tarifs.jpg",
};

export function generateStaticParams() {
  return [{ slug: BIM_FOUNDATIONS_PACKS.pageSlug }];
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const formation = getFormationBySlug(slug);
  if (!paymentLive || !formation || !hasTarifsPage(slug)) {
    return {
      title: "Page introuvable | Welearn",
      robots: { index: false, follow: false },
    };
  }
  const title = `Tarifs — ${formation.title} | Welearn`;
  const description = `Tarifs de la ${formation.title} : ${BIM_FOUNDATIONS_PACKS.pro.shortLabel} et ${BIM_FOUNDATIONS_PACKS.student.shortLabel}, paiement en ligne sécurisé par le CMI.`;
  const url = tarifsPath(slug);
  const ogImage = OG_IMAGES[slug];
  const images = ogImage
    ? [
        {
          url: ogImage,
          width: 1200,
          height: 630,
          alt: `Tarifs de la ${formation.title} : ${BIM_FOUNDATIONS_PACKS.pro.shortLabel} et ${BIM_FOUNDATIONS_PACKS.student.shortLabel}`,
        },
      ]
    : undefined;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      siteName: "Welearn",
      locale: "fr_MA",
      url,
      title,
      description,
      ...(images ? { images } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      ...(images ? { images } : {}),
    },
  };
}

const linkClass =
  "rounded text-wl-blue underline underline-offset-2 hover:no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-wl-blue focus-visible:ring-offset-2";

/** FAQ : uniquement des reprises des CGV, de la politique de remboursement et du parcours étudiant. */
const FAQ = [
  {
    question: "Quand ai-je accès à la formation ?",
    // CGV art. 8
    answer: (
      <>
        Après confirmation du paiement, vous recevez par e-mail vos identifiants
        d&apos;accès à la plateforme de formation en ligne. L&apos;accès est
        ouvert sous 24 heures ouvrées à compter de la confirmation du paiement (
        <Link href="/cgv/#article-8" className={linkClass}>
          article 8 des CGV
        </Link>
        ).
      </>
    ),
  },
  {
    question: "Comment bénéficier du Pack Étudiants ?",
    // Parcours justificatif (StudentProofForm) + page de paiement (code lié à l'e-mail)
    answer: (
      <>
        Envoyez votre justificatif de statut étudiant (PDF, JPG ou PNG, 5 Mo
        maximum). Après vérification, vous recevez par e-mail un code personnel,
        à saisir sur la page de paiement avec la même adresse e-mail.
      </>
    ),
  },
  {
    question: "Quels moyens de paiement sont acceptés ?",
    // CGV art. 6
    answer: (
      <>
        Le paiement s&apos;effectue en ligne par carte bancaire, sur la
        plateforme de paiement sécurisée du CMI (Centre Monétique
        Interbancaire), avec le protocole 3D Secure. Aucune donnée de carte
        bancaire n&apos;est collectée ni stockée par {legalEntity.name}.
      </>
    ),
  },
];

export default async function FormationTarifsPage({ params }: PageProps) {
  const { slug } = await params;
  const formation = getFormationBySlug(slug);

  if (!paymentLive || !formation || !hasTarifsPage(slug)) {
    notFound();
  }

  return (
    <>
      {/* Bandeau rouge Black Friday (emplacement réservé, vide hors promotion). */}
      <TarifsPromoBanner />

      <section
        className="bg-wl-gray-light pb-12 pt-8 lg:pb-16 lg:pt-10"
        aria-labelledby="formules-title"
      >
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <Link
            href={`/formations/${encodeURIComponent(slug)}/`}
            className={`inline-flex items-center gap-1 text-sm font-medium ${linkClass}`}
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            Retour à la formation
          </Link>

          {/* En-tête court (pas de hero) : nom, proposition de valeur, session. */}
          <header className="mb-12 mt-6 text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-wl-blue">
              Tarifs
            </p>
            <h1 className="mt-2 text-balance text-3xl font-bold tracking-tight text-wl-text md:text-4xl">
              {formation.title}
            </h1>
            <p className="mx-auto mt-3 max-w-2xl text-base leading-relaxed text-wl-text-secondary">
              {formation.subtitle}
            </p>
            {formation.session ? (
              <p className="mt-3 inline-flex items-center gap-2 text-sm text-wl-text-secondary">
                <CalendarDays
                  className="h-4 w-4 text-wl-blue"
                  aria-hidden="true"
                />
                Session : {formation.session}
              </p>
            ) : null}
          </header>

          <h2 id="formules-title" className="sr-only">
            Formules et tarifs
          </h2>
          <BimPricingCards />

          <p className="mt-10 text-center text-sm text-wl-text-secondary">
            Vous préférez être recontacté ?{" "}
            <Link href={registrationFormPath(slug)} className={linkClass}>
              Remplir le formulaire d&apos;inscription
            </Link>
          </p>
        </div>
      </section>

      <section
        className="border-y border-wl-border bg-white py-10"
        aria-label="Paiement sécurisé"
      >
        <div className="mx-auto flex max-w-5xl flex-col items-center gap-4 px-4 sm:px-6">
          {/* Mention « sécurisé par CMI » : seulement si paymentLive (défaut du composant). */}
          <PaymentSecurityLogos />
          <nav aria-label="Conditions et contact">
            <ul className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-sm">
              <li>
                <Link href="/cgv/" className={linkClass}>
                  Conditions générales de vente
                </Link>
              </li>
              <li>
                <Link href="/remboursement/" className={linkClass}>
                  Politique de remboursement
                </Link>
              </li>
              <li>
                <Link href="/contact/" className={linkClass}>
                  Contact
                </Link>
              </li>
            </ul>
          </nav>
        </div>
      </section>

      <section className="bg-white py-14 lg:py-16" aria-labelledby="faq-title">
        <div className="mx-auto max-w-3xl px-4 sm:px-6">
          <h2 id="faq-title" className="mb-6 text-2xl font-bold text-wl-text">
            Questions fréquentes
          </h2>
          <div className="divide-y divide-wl-border rounded-2xl border border-wl-border">
            {FAQ.map((item) => (
              <details key={item.question} className="group px-5 py-4">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded font-semibold text-wl-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-wl-blue focus-visible:ring-offset-2 [&::-webkit-details-marker]:hidden">
                  {item.question}
                  <ChevronDown
                    className="h-5 w-5 shrink-0 text-wl-text-secondary transition-transform group-open:rotate-180"
                    aria-hidden="true"
                  />
                </summary>
                <p className="mt-3 text-sm leading-relaxed text-wl-text-secondary">
                  {item.answer}
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
