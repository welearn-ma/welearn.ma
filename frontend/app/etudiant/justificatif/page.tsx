import { Suspense } from "react";
import type { Metadata } from "next";
import { PaymentResultFallback } from "@/features/payments/PaymentResult";
import { StudentProofForm } from "@/features/payments/StudentProofForm";

/**
 * Dépôt du justificatif étudiant (Pack Étudiants) :
 * /etudiant/justificatif/?formation=<slug de la page formation>. Non indexée.
 */
const title = "Justificatif étudiant | Welearn";
const description =
  "Envoyez votre justificatif étudiant pour accéder au Pack Étudiants de la formation BIM Foundations.";
const images = [
  {
    url: "/og/bim-justificatif-etudiant.jpg",
    width: 1200,
    height: 630,
    alt: "Formulaire de justificatif de statut étudiant — Certification BIM Foundations – Professional",
  },
];

export const metadata: Metadata = {
  title,
  description,
  robots: { index: false, follow: false },
  alternates: { canonical: "/etudiant/justificatif/" },
  openGraph: {
    type: "website",
    siteName: "Welearn",
    locale: "fr_MA",
    url: "/etudiant/justificatif/",
    title,
    description,
    images,
  },
  twitter: { card: "summary_large_image", title, description, images },
};

export default function StudentProofPage() {
  return (
    <Suspense fallback={<PaymentResultFallback />}>
      <StudentProofForm />
    </Suspense>
  );
}
