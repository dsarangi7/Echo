import { useSyncExternalStore } from "react";
import { inStoreApp, platform } from "../native/platform";
import { practiceLocalStorage } from "../practice/streak";
import { APPLE_PRODUCTS, PLUS_LIFETIME, PLUS_PRODUCTS, PLUS_SUBSCRIPTION, ownedApple, ownedProduct, toAppleOffers, toOffers, type Offer, type StoreProduct, type StorePurchase } from "./plans";

/**
 * Who has Echo Plus.
 *
 * The phone's own store is the only source: Google Play, or the App Store on an iPhone. When
 * it answers, its answer wins, including "no longer owned". When it cannot be reached (offline),
 * the last answer is kept: a lifetime purchase for good, a subscription for
 * OFFLINE_DAYS. There is no account and no server, so nothing leaves the phone.
 *
 * The website cannot sell anything. VITE_ECHO_PLUS_PREVIEW=1 unlocks Plus in a
 * build made for the owner to look at. Never set it for a build that goes to a store.
 */
export const PLUS_STORAGE_KEY = "echo-plus";
export const OFFLINE_DAYS = 14;
const DAY_MS = 86_400_000;

export type Owned = { product: string; checkedAt: number };

export type PlusStatus =
  | "web" // Browser. Buying happens in the app.
  | "loading"
  | "ready" // The store returned at least one offer.
  | "closed" // The store answered, and nothing is on sale.
  | "offline"; // The store could not be reached.

export type PlusState = {
  active: boolean;
  /** Unlocked by a preview build, not by a purchase. */
  preview: boolean;
  product: string | null;
  status: PlusStatus;
  offers: Offer[];
  busy: boolean;
  /** Last result of a tap on this page. */
  note: "" | "thanks" | "pending" | "failed" | "restored" | "nothing";
};

export function parseOwned(raw: string | null): Owned | null {
  try {
    const value = raw ? (JSON.parse(raw) as Partial<Owned>) : null;
    if (!value || typeof value.product !== "string" || !(PLUS_PRODUCTS as readonly string[]).includes(value.product)) return null;
    if (typeof value.checkedAt !== "number" || !Number.isFinite(value.checkedAt)) return null;
    return { product: value.product, checkedAt: value.checkedAt };
  } catch {
    return null;
  }
}

/** Does the saved answer still count while Play cannot be asked? */
export function stillOwned(owned: Owned | null, now: number): boolean {
  if (!owned) return false;
  if (owned.product === PLUS_LIFETIME) return true;
  return now >= owned.checkedAt - DAY_MS && now - owned.checkedAt < OFFLINE_DAYS * DAY_MS;
}

/** The name to show where a payment is explained. Each store forbids naming the other one. */
export const storeName = (): string => (platform() === "ios" ? "App Store" : "Google Play");

const PREVIEW = import.meta.env.VITE_ECHO_PLUS_PREVIEW === "1";

function firstState(): PlusState {
  let owned: Owned | null = null;
  try {
    owned = inStoreApp() ? parseOwned(practiceLocalStorage()?.getItem(PLUS_STORAGE_KEY) ?? null) : null;
  } catch {
    /* private mode */
  }
  const active = stillOwned(owned, Date.now());
  return {
    active: active || PREVIEW,
    preview: PREVIEW && !active,
    product: active ? owned!.product : null,
    status: inStoreApp() ? "loading" : "web",
    offers: [],
    busy: false,
    note: "",
  };
}

const SERVER: PlusState = { active: false, preview: false, product: null, status: "web", offers: [], busy: false, note: "" };
let state: PlusState | null = null;
const listeners = new Set<() => void>();

export function readPlus(): PlusState {
  state ??= firstState();
  return state;
}

function patch(next: Partial<PlusState>) {
  state = { ...readPlus(), ...next };
  listeners.forEach((fn) => fn());
}

function setOwned(product: string | null) {
  try {
    const storage = practiceLocalStorage();
    if (product) storage?.setItem(PLUS_STORAGE_KEY, JSON.stringify({ product, checkedAt: Date.now() } satisfies Owned));
    else storage?.removeItem(PLUS_STORAGE_KEY);
  } catch {
    /* private mode */
  }
  patch({ active: product !== null || PREVIEW, preview: product === null && PREVIEW, product });
}

type Billing = typeof import("@capgo/native-purchases");
let billing: Promise<Billing> | null = null;
function loadBilling(): Promise<Billing> {
  billing ??= import("@capgo/native-purchases");
  return billing;
}

/** Ask the store what this account owns. Throws when it cannot answer. */
async function askOwned(): Promise<string | null> {
  const { NativePurchases } = await loadBilling();
  if (platform() === "ios") {
    const { purchases } = (await NativePurchases.getPurchases({ onlyCurrentEntitlements: true })) as { purchases: StorePurchase[] };
    return ownedApple(purchases);
  }
  const { purchases } = (await NativePurchases.getPurchases()) as { purchases: StorePurchase[] };
  // A pending payment that cleared later still needs its receipt confirmed, or Play refunds it after 3 days.
  for (const purchase of purchases) {
    if (purchase.purchaseState === "1" && purchase.isAcknowledged === false && purchase.purchaseToken) {
      await NativePurchases.acknowledgePurchase({ purchaseToken: purchase.purchaseToken }).catch(() => undefined);
    }
  }
  return ownedProduct(purchases);
}

async function askOffers(): Promise<Offer[]> {
  const { NativePurchases, PURCHASE_TYPE } = await loadBilling();
  const ask = async (id: string, type: "SUBS" | "INAPP") => {
    try {
      const { products } = await NativePurchases.getProducts({ productIdentifiers: [id], productType: PURCHASE_TYPE[type] });
      return products as unknown as StoreProduct[];
    } catch (err) {
      // "Product not found" only means that product is not on sale.
      if ((err as { code?: string } | null)?.code === "PRODUCT_NOT_FOUND") return [];
      throw err;
    }
  };
  if (platform() === "ios") {
    const { products } = await NativePurchases.getProducts({ productIdentifiers: Object.values(APPLE_PRODUCTS) });
    return toAppleOffers(products as unknown as StoreProduct[]);
  }
  return toOffers(await ask(PLUS_SUBSCRIPTION, "SUBS"), await ask(PLUS_LIFETIME, "INAPP"));
}

/** On launch and when the Plus page opens. Safe to call often. */
export async function refreshPlus(): Promise<void> {
  if (!inStoreApp()) return;
  try {
    setOwned(await askOwned());
    const offers = await askOffers();
    patch({ offers, status: offers.length > 0 ? "ready" : "closed" });
  } catch {
    patch({ status: "offline" });
  }
}

export async function buyPlus(offer: Offer): Promise<void> {
  if (!inStoreApp() || readPlus().busy) return;
  patch({ busy: true, note: "" });
  try {
    const { NativePurchases, PURCHASE_TYPE } = await loadBilling();
    await NativePurchases.purchaseProduct({
      productIdentifier: offer.productId,
      productType: offer.plan === "lifetime" ? PURCHASE_TYPE.INAPP : PURCHASE_TYPE.SUBS,
      ...(offer.basePlanId ? { planIdentifier: offer.basePlanId } : {}),
      ...(offer.offerToken ? { offerToken: offer.offerToken } : {}),
    });
    // Unlock on the store's own list, not on the reply to the tap.
    const product = await askOwned();
    setOwned(product);
    patch({ note: product ? "thanks" : "pending" });
  } catch (err) {
    const { code, message } = (err ?? {}) as { code?: string; message?: string };
    // The App Store side sends words where Google Play sends a code.
    if (code === "USER_CANCELED" || message === "User cancelled") patch({ note: "" });
    else if (code === "PURCHASE_PENDING" || message === "Transaction pending") patch({ note: "pending" });
    else if (code === "ITEM_ALREADY_OWNED") await restorePlus(true);
    else patch({ note: "failed" });
  } finally {
    patch({ busy: false });
  }
}

export async function restorePlus(force = false): Promise<void> {
  if (!inStoreApp() || (readPlus().busy && !force)) return;
  patch({ busy: true, note: "" });
  try {
    // Apple wants a sign-in when someone asks to restore. Play already knows the account.
    if (platform() === "ios" && !force) await (await loadBilling()).NativePurchases.restorePurchases();
    const product = await askOwned();
    setOwned(product);
    patch({ note: product ? "restored" : "nothing" });
  } catch {
    patch({ note: "failed" });
  } finally {
    patch({ busy: false });
  }
}

/** The store's own page to change or cancel the subscription. */
export async function managePlus(): Promise<void> {
  if (!inStoreApp()) return;
  const { NativePurchases } = await loadBilling();
  await NativePurchases.manageSubscriptions().catch(() => undefined);
}

export function usePlus(): PlusState {
  return useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    readPlus,
    () => SERVER,
  );
}
