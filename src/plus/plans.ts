/**
 * Echo Plus: what it sells and what stays free.
 *
 * Play Console needs these exact ids (docs/echo-plus.md):
 *   subscription  echo_plus           base plans: monthly, yearly
 *   one-time      echo_plus_lifetime
 *
 * The app shows whichever of them Google Play returns, at Play's own price.
 * A price is never written in the app.
 */
export const PLUS_SUBSCRIPTION = "echo_plus";
export const PLUS_LIFETIME = "echo_plus_lifetime";
export const PLUS_PRODUCTS = [PLUS_SUBSCRIPTION, PLUS_LIFETIME] as const;

export type PlanId = "monthly" | "yearly" | "lifetime";
export const PLAN_ORDER: readonly PlanId[] = ["yearly", "monthly", "lifetime"];

export const PLAN_COPY: Record<PlanId, { en: string; zh: string; per: string; perZh: string }> = {
  monthly: { en: "Monthly", zh: "按月", per: "each month, renews until you cancel", perZh: "每月自动续订，可随时取消" },
  yearly: { en: "Yearly", zh: "按年", per: "each year, renews until you cancel", perZh: "每年自动续订，可随时取消" },
  lifetime: { en: "Once, forever", zh: "一次买断", per: "one payment, no renewal", perZh: "只付一次，不续订" },
};

export type Offer = {
  plan: PlanId;
  productId: string;
  /** Google Play's own text, such as "¥18.00". */
  price: string;
  offerToken?: string;
  basePlanId?: string;
};

/** The parts of a Play product this app reads. */
export type StoreProduct = {
  identifier: string;
  planIdentifier?: string;
  priceString: string;
  offerToken?: string;
  offerId?: string | null;
};

export type StorePurchase = {
  productIdentifier: string;
  purchaseState?: string;
  isAcknowledged?: boolean;
  purchaseToken?: string;
};

/** Subscriptions come back as identifier = base plan, planIdentifier = product. */
export function toOffers(subs: readonly StoreProduct[], once: readonly StoreProduct[]): Offer[] {
  const out: Offer[] = [];
  for (const product of subs) {
    const plan = product.identifier as PlanId;
    if (product.planIdentifier !== PLUS_SUBSCRIPTION || (plan !== "monthly" && plan !== "yearly")) continue;
    // One line per base plan. Promotional offers stay in Play Console until this screen can explain them.
    if (product.offerId || out.some((offer) => offer.plan === plan)) continue;
    out.push({
      plan,
      productId: PLUS_SUBSCRIPTION,
      price: product.priceString,
      offerToken: product.offerToken,
      basePlanId: product.identifier,
    });
  }
  const forever = once.find((product) => product.identifier === PLUS_LIFETIME);
  if (forever) out.push({ plan: "lifetime", productId: PLUS_LIFETIME, price: forever.priceString });
  return out.sort((a, b) => PLAN_ORDER.indexOf(a.plan) - PLAN_ORDER.indexOf(b.plan));
}

/** Google Play state "1" is purchased. "2" is pending, which does not unlock anything yet. */
export function ownedProduct(purchases: readonly StorePurchase[]): string | null {
  const mine = purchases.filter((p) => p.purchaseState === "1" && (PLUS_PRODUCTS as readonly string[]).includes(p.productIdentifier));
  return (mine.find((p) => p.productIdentifier === PLUS_LIFETIME) ?? mine[0])?.productIdentifier ?? null;
}

/** What stays free and what Plus adds. Shown on the Plus page. */
export const PLUS_TABLE: readonly { en: string; zh: string; free: string; plus: string }[] = [
  { en: "Lessons, HSK 1, Watch, Translate, daily games, friends", zh: "课文、HSK 1、看戏、翻译、每日游戏、好友", free: "✓", plus: "✓" },
  { en: "Rated puzzles a day", zh: "每天的积分题", free: "10", plus: "∞" },
  { en: "Incense runs a day", zh: "每天的一炷香", free: "1", plus: "∞" },
  { en: "Extra word games a day", zh: "每天加玩的单词游戏", free: "3", plus: "∞" },
  { en: "Role-plays, each language", zh: "情景对话（每种语言）", free: "5", plus: "all 10" },
  { en: "Study courses, each language", zh: "学习课程（每种语言）", free: "3 lines of each", plus: "all 50 lines" },
  { en: "Cat wardrobe", zh: "课猫衣柜", free: "—", plus: "✓" },
];
