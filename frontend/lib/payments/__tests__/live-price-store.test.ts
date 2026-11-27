import { describe, expect, it } from "vitest";
import {
  CHECK_MS,
  createLivePriceStore,
  REVALIDATE_MS,
  type FetchResult,
  type LiveClock,
} from "@/lib/payments/live-price-store";
import { expirePackPrice, promotionEndMs } from "@/lib/payments/promo-expiry";
import type { PackPrice } from "@/lib/payments/tarifs";

/*
 * Fin d'une promotion PENDANT qu'une page est ouverte : le magasin retire la
 * promotion à l'instant exact de sa fin, sans rechargement, puis relit l'API.
 * Horloge et minuteries simulées.
 */

const BLACK_FRIDAY = { label: "Black Friday", percent_off: 25, ends_at: "2026-12-01T00:00:00+00:00" };
const END = new Date("2026-12-01T00:00:00Z").getTime();

const PROMO: Record<"pro" | "student", PackPrice> = {
  pro: { list: 8500, amount: 6375, promotion: BLACK_FRIDAY },
  student: { list: 5000, amount: 3750, promotion: BLACK_FRIDAY },
};
const NORMAL: Record<"pro" | "student", PackPrice> = {
  pro: { list: 8500, amount: 8500, promotion: null },
  student: { list: 5000, amount: 5000, promotion: null },
};

function fakeClock(start: number) {
  let now = start;
  let hidden = false;
  let onVisible: (() => void) | null = null;
  const timers = new Map<number, { at: number; callback: () => void }>();
  let nextId = 1;
  const clock: LiveClock = {
    now: () => now,
    wall: () => now,
    setTimer: (callback, ms) => {
      const id = nextId++;
      timers.set(id, { at: now + ms, callback });
      return id;
    },
    clearTimer: (id) => void timers.delete(id as number),
    isHidden: () => hidden,
    watchVisibility: (callback) => {
      onVisible = callback;
      return () => {
        onVisible = null;
      };
    },
  };
  /** Avance l'horloge en déclenchant les minuteries échues, dans l'ordre. */
  async function advanceTo(target: number) {
    for (;;) {
      const due = [...timers.entries()].filter(([, t]) => t.at <= target).sort((a, b) => a[1].at - b[1].at)[0];
      if (!due) break;
      timers.delete(due[0]);
      now = Math.max(now, due[1].at);
      due[1].callback();
      await flush();
    }
    now = target;
  }
  return {
    clock,
    advanceTo,
    pendingTimers: () => timers.size,
    setHidden: (value: boolean) => {
      hidden = value;
      if (!value) onVisible?.();
    },
    now: () => now,
  };
}

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

function setup(start: number, server: { prices: Record<"pro" | "student", PackPrice> | "down" }) {
  const fake = fakeClock(start);
  const calls: number[] = [];
  const store = createLivePriceStore({
    keys: ["pro", "student"] as const,
    fetchOne: async (key): Promise<FetchResult<PackPrice>> => {
      calls.push(fake.now());
      if (server.prices === "down") return { kind: "error" };
      return { kind: "ready", price: server.prices[key] };
    },
    expire: expirePackPrice,
    promotionEnd: (price) => promotionEndMs(price.promotion),
    clock: fake.clock,
  });
  let notified = 0;
  const unsubscribe = store.subscribe(() => {
    notified += 1;
  });
  return { store, fake, calls, unsubscribe, notified: () => notified };
}

const promotionOf = (store: ReturnType<typeof setup>["store"]) => {
  const snap = store.getSnapshot();
  return [snap.pro, snap.student].map((entry) => (entry.kind === "ready" ? entry.price : entry.kind));
};

describe("live expiry while a page is open (no reload, no deploy)", () => {
  it("promo prices until the last millisecond, catalogue prices at ends_at, then the API is read again", async () => {
    const server = { prices: PROMO as typeof PROMO | "down" };
    const { store, fake, calls } = setup(END - 90_000, server);
    await flush();
    expect(promotionOf(store)).toEqual([PROMO.pro, PROMO.student]);

    await fake.advanceTo(END - 1);
    expect(promotionOf(store)).toEqual([PROMO.pro, PROMO.student]);

    server.prices = NORMAL; // le backend, à l'heure du serveur
    const before = calls.length;
    await fake.advanceTo(END);
    expect(promotionOf(store)).toEqual([NORMAL.pro, NORMAL.student]);
    expect(calls.length).toBe(before + 2); // relecture de confirmation
    expect(fake.pendingTimers()).toBe(0); // plus de promotion : plus de minuterie
  });

  it("API down at the end → catalogue prices anyway (last prices kept, promotion removed)", async () => {
    const server = { prices: PROMO as typeof PROMO | "down" };
    const { store, fake } = setup(END - 10_000, server);
    await flush();
    server.prices = "down";
    await fake.advanceTo(END + 5_000);
    expect(promotionOf(store)).toEqual([NORMAL.pro, NORMAL.student]);
  });

  it("deactivated early in the admin → normal prices on the next revalidation (≤ 2 min, tab visible)", async () => {
    const start = new Date("2026-11-28T10:00:00Z").getTime();
    const server = { prices: PROMO as typeof PROMO | "down" };
    const { store, fake } = setup(start, server);
    await flush();
    server.prices = NORMAL;
    await fake.advanceTo(start + REVALIDATE_MS - CHECK_MS);
    expect(promotionOf(store)).toEqual([PROMO.pro, PROMO.student]);
    await fake.advanceTo(start + REVALIDATE_MS + CHECK_MS);
    expect(promotionOf(store)).toEqual([NORMAL.pro, NORMAL.student]);
  });

  it("hidden tab → no polling; back on the tab → read again", async () => {
    const start = new Date("2026-11-28T10:00:00Z").getTime();
    const server = { prices: PROMO as typeof PROMO | "down" };
    const { store, fake, calls } = setup(start, server);
    await flush();
    fake.setHidden(true);
    const before = calls.length;
    await fake.advanceTo(start + 10 * 60_000);
    expect(calls.length).toBe(before);
    server.prices = NORMAL;
    fake.setHidden(false);
    await flush();
    expect(promotionOf(store)).toEqual([NORMAL.pro, NORMAL.student]);
  });

  it("no promotion → no timer, no polling", async () => {
    const { fake, calls } = setup(new Date("2026-12-02T10:00:00Z").getTime(), { prices: NORMAL });
    await flush();
    expect(fake.pendingTimers()).toBe(0);
    await fake.advanceTo(new Date("2026-12-02T12:00:00Z").getTime());
    expect(calls.length).toBe(2);
  });

  it("page opened after the end with a stale promo payload → catalogue prices straight away", async () => {
    const { store } = setup(END + 1, { prices: PROMO });
    await flush();
    expect(promotionOf(store)).toEqual([NORMAL.pro, NORMAL.student]);
  });

  it("put (price re-read at checkout) replaces the displayed price", async () => {
    const { store, fake } = setup(new Date("2026-11-28T10:00:00Z").getTime(), { prices: PROMO });
    await flush();
    store.put("pro", NORMAL.pro);
    expect(promotionOf(store)[0]).toEqual(NORMAL.pro);
    expect(fake.now()).toBeGreaterThan(0);
  });
});
