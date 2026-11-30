"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, X } from "lucide-react";
import { paymentLive } from "@/config/site";
import { BIM_FOUNDATIONS_PACKS } from "@/data/payment";
import { useBimPromotion } from "@/features/payments/useBimPackPrices";
import {
  formatOfferEndShort,
  formatPromotionPercent,
  promotionScreenReaderText,
  type BimPromoState,
} from "@/lib/payments/bim-promo";
import { formatPackAmount, tarifsPath } from "@/lib/payments/tarifs";
import { PROMO_COLORS } from "./colors";
import { writePromoHint } from "./promo-hint";
import { SatinBow } from "./SatinBow";

const { black: BLACK, gold: GOLD, goldText: GOLD_TEXT } = PROMO_COLORS;

const TARIFS_PATH = tarifsPath(BIM_FOUNDATIONS_PACKS.pageSlug);

// ---------------------------------------------------------------------------
// Bandeau d'annonce (tout le site)
// ---------------------------------------------------------------------------

/**
 * Pages sans bandeau : paiement et résultats (/paiement/*), et la page
 * tarifs elle-même (elle a son bandeau rouge et le lien y mènerait).
 */
export function announcementBarAllowed(pathname: string): boolean {
  const path = pathname.endsWith("/") ? pathname : `${pathname}/`;
  return !path.startsWith("/paiement/") && path !== TARIFS_PATH;
}

/** « Black Friday : −25 % sur la certification BIM Foundations jusqu'au lundi 30/11 ». */
export function announcementText(promo: Extract<BimPromoState, { kind: "active" }>): string {
  const end = formatOfferEndShort(promo.promotion.ends_at, { time: false });
  return `${promo.promotion.label} : ${formatPromotionPercent(promo.promotion)} sur la certification BIM Foundations${end ? ` jusqu'au ${end}` : ""}`;
}

export function PromoAnnouncementBarView({
  promo,
  onDismiss,
}: {
  promo: BimPromoState;
  onDismiss: () => void;
}) {
  if (promo.kind !== "active") return null;
  return (
    <div
      role="region"
      aria-label={`Promotion ${promo.promotion.label}`}
      className="wl-bar-in overflow-hidden text-white"
      style={{ backgroundColor: BLACK }}
    >
      <div className="relative mx-auto flex min-h-10 max-w-7xl items-center justify-center px-12 py-2 text-center text-sm">
        <Link
          href={TARIFS_PATH}
          className="rounded font-medium text-white underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
        >
          {announcementText(promo)}
          <span className="ml-2 hidden items-center gap-1 font-semibold sm:inline-flex" style={{ color: GOLD_TEXT }}>
            Voir les tarifs
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
        </Link>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Fermer l'annonce"
          className="absolute right-3 top-1/2 -translate-y-1/2 rounded p-1.5 text-white/80 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
      <span aria-hidden="true" className="block h-px" style={{ backgroundColor: GOLD }} />
    </div>
  );
}

const DISMISS_PREFIX = "wl-bf-announcement-dismissed:";
const NO_PROMOTION: BimPromoState = { kind: "none" };

function readDismissed(key: string): boolean {
  try {
    return window.sessionStorage.getItem(key) === "1";
  } catch {
    return false;
  }
}

export function PromoAnnouncementBar() {
  const pathname = usePathname();
  const promo = useBimPromotion();
  // Fermeture mémorisée pour la session et pour CETTE promotion (date de fin).
  const key = promo.kind === "active" ? `${DISMISS_PREFIX}${promo.promotion.ends_at}` : null;
  const [dismissedKey, setDismissedKey] = useState<string | null>(null);
  // Indice pour la page tarifs (place du bandeau réservée avant affichage).
  const visible = paymentLive ? promo : NO_PROMOTION;
  useEffect(() => writePromoHint(visible), [visible]);

  if (!paymentLive || !key || !announcementBarAllowed(pathname)) return null;
  // Lecture synchrone (client uniquement : la promotion n'est jamais active
  // au rendu statique) : pas de clignotement d'un bandeau déjà fermé.
  if (dismissedKey === key || readDismissed(key)) return null;

  return (
    <PromoAnnouncementBarView
      promo={promo}
      onDismiss={() => {
        try {
          window.sessionStorage.setItem(key, "1");
        } catch {
          // Stockage indisponible : fermé pour cette page seulement.
        }
        setDismissedKey(key);
      }}
    />
  );
}

// ---------------------------------------------------------------------------
// Barre d'action collante (mobile, page formation)
// ---------------------------------------------------------------------------

export function StickyPromoCtaView({ promo, visible }: { promo: BimPromoState; visible: boolean }) {
  if (promo.kind !== "active") return null;
  return (
    <>
      {/* Espace en bas de page pour ne rien masquer sous la barre (mobile). */}
      <div aria-hidden="true" className="h-20 md:hidden" />
      <div
        className={`fixed inset-x-0 bottom-0 z-40 border-t px-4 py-3 text-white shadow-[0_-8px_24px_-12px_rgba(0,0,0,0.5)] transition-transform duration-300 motion-reduce:transition-none md:hidden ${
          visible ? "translate-y-0" : "invisible translate-y-full"
        }`}
        style={{ backgroundColor: BLACK, borderColor: GOLD }}
      >
        <div className="mx-auto flex max-w-md items-center justify-between gap-3">
          <div className="relative min-w-0 pl-10">
            <span aria-hidden="true" className="absolute left-0 top-1/2 -translate-y-1/2">
              <SatinBow width={32} />
            </span>
            <span className="sr-only">{promotionScreenReaderText(promo.promotion)}. </span>
            <p className="text-xs leading-4 text-white/80">
              <span className="sr-only">Prix normal : </span>
              <s>{formatPackAmount(promo.lowest.list)} TTC</s>
            </p>
            <p className="text-sm font-bold leading-5">dès {formatPackAmount(promo.lowest.amount)} TTC</p>
          </div>
          <Link
            href={TARIFS_PATH}
            tabIndex={visible ? undefined : -1}
            className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-md px-4 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-black"
            style={{ backgroundColor: GOLD, color: BLACK }}
          >
            Voir les tarifs
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </>
  );
}

/**
 * Apparaît quand le bouton principal du hero (`targetId`) est sorti de
 * l'écran par le haut. Mobile uniquement (md:hidden).
 */
export function StickyPromoCta({ targetId }: { targetId: string }) {
  const promo = useBimPromotion();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const target = document.getElementById(targetId);
    if (!target || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => {
      setVisible(!entry.isIntersecting && entry.boundingClientRect.top < 0);
    });
    observer.observe(target);
    return () => observer.disconnect();
  }, [targetId]);

  if (!paymentLive) return null;
  return <StickyPromoCtaView promo={promo} visible={visible} />;
}
