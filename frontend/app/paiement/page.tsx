import { Suspense } from "react";
import type { Metadata } from "next";
import { ProductCheckout } from "@/features/payments/ProductCheckout";
import { PaymentResultFallback } from "@/features/payments/PaymentResult";

/**
 * Page de paiement /paiement/?produit=<slug>. Non indexée ; liée uniquement
 * depuis le bloc tarifs des pages formation (affiché si paymentLive) et les
 * e-mails de codes.
 */
const title = "Paiement | Welearn";
const description =
  "Finalisez votre inscription à la formation BIM Foundations (Pack Professionnels ou Pack Étudiants). Paiement par carte bancaire sécurisé via CMI.";
// Image d'aperçu avec prix : à régénérer après tout changement de prix ou promotion.
const images = [
  {
    url: "/og/bim-paiement.jpg",
    width: 1200,
    height: 630,
    alt: "Récapitulatif de commande BIM Foundations Professional — paiement en ligne Welearn",
  },
];

export const metadata: Metadata = {
  title,
  description,
  robots: { index: false, follow: false },
  alternates: { canonical: "/paiement/" },
  openGraph: {
    type: "website",
    siteName: "Welearn",
    locale: "fr_MA",
    url: "/paiement/",
    title,
    description,
    images,
  },
  twitter: { card: "summary_large_image", title, description, images },
};

export default function PaymentPage() {
  return (
    <Suspense fallback={<PaymentResultFallback />}>
      <ProductCheckout />
    </Suspense>
  );
}
