/**
 * Magasin de prix « vivants » : prix lus via l'API (heure du serveur,
 * promotion comprise), qui suivent la fin d'une promotion SANS rechargement.
 *
 *   - À la fin exacte (ends_at) d'une promotion affichée : elle est retirée
 *     tout de suite (prix catalogue), puis l'API est relue pour confirmer.
 *   - Tant qu'une promotion est affichée et l'onglet visible : relecture
 *     toutes les 2 min (désactivation anticipée dans l'admin), et au retour
 *     sur l'onglet si les prix ont plus d'une minute.
 *   - Aucune promotion affichée : aucune minuterie, aucune requête.
 *   - Erreur réseau passagère : les derniers prix lus sont gardés (sans la
 *     promotion terminée) ; 404 : produit indisponible.
 *
 * Indépendant de React et du navigateur (horloge et minuteries injectées) :
 * testé avec de fausses minuteries (lib/payments/__tests__/live-price-store.test.ts).
 */

export type LiveEntry<T> =
  | { kind: "loading" }
  | { kind: "ready"; price: T }
  /** `missing` : produit inconnu ou inactif (404) ; sinon API injoignable. */
  | { kind: "unavailable"; missing?: true };

export type FetchResult<T> = { kind: "ready"; price: T } | { kind: "missing" } | { kind: "error" };

export type LiveClock = {
  /** Horloge des promotions (promoNow). */
  now: () => number;
  /** Heure réelle (âge des données). */
  wall: () => number;
  setTimer: (callback: () => void, ms: number) => unknown;
  clearTimer: (handle: unknown) => void;
  isHidden: () => boolean;
  /** Abonnement au retour sur l'onglet ; renvoie le désabonnement. */
  watchVisibility: (onVisible: () => void) => () => void;
};

export type LivePriceStoreOptions<K extends string, T> = {
  keys: readonly K[];
  fetchOne: (key: K) => Promise<FetchResult<T>>;
  /** Le même prix sans sa promotion si elle est terminée à `now` (même objet sinon). */
  expire: (price: T, now: number) => T;
  /** Fin (ms) de la promotion portée par ce prix, ou null. */
  promotionEnd: (price: T) => number | null;
  clock: LiveClock;
};

/** Vérification de fin la plus espacée (sommeil, onglet en arrière-plan). */
export const CHECK_MS = 15_000;
/** Relecture de l'API tant qu'une promotion est affichée. */
export const REVALIDATE_MS = 2 * 60_000;
/** Relecture au retour sur l'onglet, si les prix ont plus que ça. */
export const VISIBLE_REVALIDATE_MS = 60_000;
/** Relecture à l'abonnement d'un composant, si les prix ont plus que ça. */
export const MAX_AGE_MS = 5 * 60_000;

export type LivePriceStore<K extends string, T> = {
  subscribe: (listener: () => void) => () => void;
  getSnapshot: () => Record<K, LiveEntry<T>>;
  getServerSnapshot: () => Record<K, LiveEntry<T>>;
  /** Prix relu ailleurs (ex. vérification au moment de payer). */
  put: (key: K, price: T) => void;
  /** Relecture immédiate de l'API. */
  refresh: () => Promise<void>;
};

export function createLivePriceStore<K extends string, T>(
  options: LivePriceStoreOptions<K, T>,
): LivePriceStore<K, T> {
  const { keys, fetchOne, expire, promotionEnd, clock } = options;
  const loading = Object.fromEntries(keys.map((key) => [key, { kind: "loading" }])) as Record<K, LiveEntry<T>>;

  let snapshot = loading;
  let loadedAt: number | null = null;
  let inFlight: Promise<void> | null = null;
  let timer: unknown = null;
  let unwatch: (() => void) | null = null;
  const listeners = new Set<() => void>();

  const emit = () => listeners.forEach((listener) => listener());

  function set(next: Record<K, LiveEntry<T>>): void {
    if (keys.every((key) => next[key] === snapshot[key])) return;
    snapshot = next;
    emit();
  }

  function expired(entries: Record<K, LiveEntry<T>>, now: number): Record<K, LiveEntry<T>> {
    let changed = false;
    const next = { ...entries };
    for (const key of keys) {
      const entry = entries[key];
      if (entry.kind !== "ready") continue;
      const price = expire(entry.price, now);
      if (price !== entry.price) {
        next[key] = { kind: "ready", price };
        changed = true;
      }
    }
    return changed ? next : entries;
  }

  /** Retire les promotions terminées ; true si quelque chose a changé. */
  function expireNow(): boolean {
    const next = expired(snapshot, clock.now());
    if (next === snapshot) return false;
    set(next);
    return true;
  }

  function nextEnd(): number | null {
    const ends = keys.flatMap((key) => {
      const entry = snapshot[key];
      const end = entry.kind === "ready" ? promotionEnd(entry.price) : null;
      return end === null ? [] : [end];
    });
    return ends.length ? Math.min(...ends) : null;
  }

  function stopTimer(): void {
    if (timer !== null) clock.clearTimer(timer);
    timer = null;
  }

  function schedule(): void {
    stopTimer();
    const end = nextEnd();
    if (listeners.size === 0 || end === null) return;
    timer = clock.setTimer(tick, Math.max(0, Math.min(end - clock.now(), CHECK_MS)));
  }

  function stale(maxAge: number): boolean {
    return loadedAt === null || clock.wall() - loadedAt >= maxAge;
  }

  function tick(): void {
    timer = null;
    if (expireNow()) {
      void load();
      return;
    }
    if (!clock.isHidden() && stale(REVALIDATE_MS)) {
      void load();
      return;
    }
    schedule();
  }

  function merge(previous: LiveEntry<T>, result: FetchResult<T>): LiveEntry<T> {
    if (result.kind === "ready") return { kind: "ready", price: result.price };
    if (result.kind === "missing") return { kind: "unavailable", missing: true };
    // Erreur passagère : derniers prix gardés (déjà sans promotion terminée).
    return previous.kind === "ready" ? previous : { kind: "unavailable" };
  }

  function load(): Promise<void> {
    if (inFlight) return inFlight;
    inFlight = Promise.all(keys.map((key) => fetchOne(key).catch((): FetchResult<T> => ({ kind: "error" }))))
      .then((results) => {
        loadedAt = clock.wall();
        const next = { ...snapshot };
        keys.forEach((key, index) => {
          next[key] = merge(snapshot[key], results[index]);
        });
        set(expired(next, clock.now()));
      })
      .finally(() => {
        inFlight = null;
        schedule();
      });
    return inFlight;
  }

  function onVisible(): void {
    if (expireNow() || (nextEnd() !== null && stale(VISIBLE_REVALIDATE_MS))) {
      void load();
      return;
    }
    schedule();
  }

  return {
    subscribe(listener) {
      listeners.add(listener);
      if (!unwatch) unwatch = clock.watchVisibility(onVisible);
      if (stale(MAX_AGE_MS)) void load();
      else if (!expireNow()) schedule();
      else void load();
      return () => {
        listeners.delete(listener);
        if (listeners.size === 0) {
          stopTimer();
          unwatch?.();
          unwatch = null;
        }
      };
    },
    getSnapshot: () => snapshot,
    getServerSnapshot: () => loading,
    put(key, price) {
      loadedAt = clock.wall();
      set(expired({ ...snapshot, [key]: { kind: "ready", price } }, clock.now()));
      schedule();
    },
    refresh: () => load(),
  };
}
