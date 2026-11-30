"use client";

import type React from "react";
import { usePathname } from "next/navigation";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { PromoAnnouncementBar } from "@/features/promo/PromoBars";

export function SiteChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isAdminRoute = pathname.startsWith("/admin");

  if (isAdminRoute) {
    return <main>{children}</main>;
  }

  return (
    <>
      {/* Bandeau Black Friday : seulement pendant une promotion BIM Foundations active. */}
      <PromoAnnouncementBar />
      <Navbar />
      <main>{children}</main>
      <Footer />
    </>
  );
}
