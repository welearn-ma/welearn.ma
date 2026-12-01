import type React from "react";
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { AnalyticsGate } from "@/components/analytics-gate";
import { AuthGuard } from "@/components/AuthGuard";
import { CookieConsent } from "@/components/cookie-consent";
import { SiteChrome } from "@/components/layout/site-chrome";
import { PROMO_HINT_SCRIPT } from "@/features/promo/promo-hint";
import "./globals.css";

const _geist = Geist({ subsets: ["latin"] });
const _geistMono = Geist_Mono({ subsets: ["latin"] });

export const metadata: Metadata = {
  // URLs absolues dans le HTML exporté (og:image, canonical…).
  metadataBase: new URL("https://welearn.ma"),
  title: "Welearn — Formation BIM, Construction & Immobilier au Maroc",
  description:
    "Welearn est la plateforme EdTech de référence pour les professionnels du BTP et de l'immobilier. Formations certifiantes, digital learning, mastères et académies d'entreprise.",
  keywords:
    "formation BIM Maroc, certification buildingSMART, EdTech BTP, formation immobilier maroc, MOOC construction, digital learning BTP, mastère BIM EHTP, formation continue Maroc, accompagnement CSF",
  generator: "@wa1ead",
  icons: {
    icon: [
      {
        url: "/images/icon-welearn-black.png",
        media: "(prefers-color-scheme: light)",
      },
      {
        url: "/images/icon-welearn-white.png",
        media: "(prefers-color-scheme: dark)",
      },
      {
        url: "/images/welearn-icon.png",
        type: "image/png",
      },
    ],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    // suppressHydrationWarning : data-promo-hint est posé avant l'hydratation.
    <html lang="fr" suppressHydrationWarning>
      <head>
        {/* Place du bandeau de promotion réservée avant affichage (features/promo/promo-hint.ts). */}
        <script dangerouslySetInnerHTML={{ __html: PROMO_HINT_SCRIPT }} />
      </head>
      <body className={`font-sans antialiased`}>
        <AuthGuard>
          <SiteChrome>{children}</SiteChrome>
        </AuthGuard>
        <CookieConsent />
        {/* Google Analytics : chargé uniquement après consentement explicite. */}
        <AnalyticsGate />
      </body>
    </html>
  );
}
