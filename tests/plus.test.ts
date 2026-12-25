import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { COURSE_PREVIEW_LINES, courses, coursesFor, scenesFor } from "../src/coach/content";
import { courseRun } from "../src/coach/plan";
import { PLUS_LIFETIME, PLUS_SUBSCRIPTION, PLUS_TABLE, ownedProduct, toOffers, type StoreProduct } from "../src/plus/plans";
import { OFFLINE_DAYS, parseOwned, stillOwned } from "../src/plus/store";
import { FREE_GAMES_PER_DAY } from "../src/games/store";
import { FREE_RATED_PER_DAY, FREE_RUNS_PER_DAY } from "../src/puzzles/store";

const DAY = 86_400_000;
const sub = (plan: string, price: string, more: Partial<StoreProduct> = {}): StoreProduct => ({
  identifier: plan, planIdentifier: PLUS_SUBSCRIPTION, priceString: price, offerToken: `t-${plan}`, ...more,
});

describe("Echo Plus offers", () => {
  it("lists what Google Play returns, at Play's price, and nothing else", () => {
    const offers = toOffers(
      [sub("monthly", "¥18.00"), sub("yearly", "¥0.00", { offerId: "trial" }), sub("yearly", "¥128.00"), sub("weekly", "¥1.00"), sub("monthly", "¥9.00", { planIdentifier: "other" })],
      [{ identifier: PLUS_LIFETIME, priceString: "¥298.00" }, { identifier: "other", priceString: "¥1.00" }],
    );
    expect(offers.map((o) => [o.plan, o.price, o.productId, o.basePlanId, o.offerToken])).toEqual([
      ["yearly", "¥128.00", PLUS_SUBSCRIPTION, "yearly", "t-yearly"],
      ["monthly", "¥18.00", PLUS_SUBSCRIPTION, "monthly", "t-monthly"],
      ["lifetime", "¥298.00", PLUS_LIFETIME, undefined, undefined],
    ]);
    expect(toOffers([], [])).toEqual([]);
  });

  it("never writes a price in the app", () => {
    for (const file of ["src/plus/plans.ts", "src/plus/store.ts", "src/components/PlusSheet.tsx", "src/components/SettingsSheet.tsx"]) {
      const code = readFileSync(file, "utf8").replace(/^\s*(?:\/\*\*|\*|\/\/).*$/gm, "");
      expect(code, file).not.toMatch(/[¥$€₹]\s?\d/);
    }
  });
});

describe("Echo Plus ownership", () => {
  it("unlocks on a finished purchase only", () => {
    expect(ownedProduct([])).toBeNull();
    expect(ownedProduct([{ productIdentifier: PLUS_SUBSCRIPTION, purchaseState: "2" }])).toBeNull();
    expect(ownedProduct([{ productIdentifier: PLUS_SUBSCRIPTION }])).toBeNull();
    expect(ownedProduct([{ productIdentifier: "something_else", purchaseState: "1" }])).toBeNull();
    expect(ownedProduct([{ productIdentifier: PLUS_SUBSCRIPTION, purchaseState: "1" }])).toBe(PLUS_SUBSCRIPTION);
    expect(ownedProduct([{ productIdentifier: PLUS_SUBSCRIPTION, purchaseState: "1" }, { productIdentifier: PLUS_LIFETIME, purchaseState: "1" }])).toBe(PLUS_LIFETIME);
  });

  it("keeps a lifetime purchase offline for good and a subscription for two weeks", () => {
    const now = Date.UTC(2026, 11, 22);
    const at = (product: string, days: number) => ({ product, checkedAt: now - days * DAY });
    expect(stillOwned(null, now)).toBe(false);
    expect(stillOwned(at(PLUS_LIFETIME, 900), now)).toBe(true);
    expect(stillOwned(at(PLUS_SUBSCRIPTION, OFFLINE_DAYS - 1), now)).toBe(true);
    expect(stillOwned(at(PLUS_SUBSCRIPTION, OFFLINE_DAYS), now)).toBe(false);
    // A clock set back does not make a subscription last.
    expect(stillOwned(at(PLUS_SUBSCRIPTION, -30), now)).toBe(false);
  });

  it("ignores a damaged save", () => {
    for (const raw of [null, "", "{", "[]", "1", '{"product":"x","checkedAt":1}', '{"product":"echo_plus"}', '{"product":"echo_plus","checkedAt":"1"}']) {
      expect(parseOwned(raw), String(raw)).toBeNull();
    }
    expect(parseOwned('{"product":"echo_plus","checkedAt":5}')).toEqual({ product: "echo_plus", checkedAt: 5 });
  });

  it("is never switched on for a normal build", () => {
    for (const file of [".env", ".env.local", ".env.production", "package.json", "vite.config.ts", "vercel.json", ".github/workflows/pages.yml"]) {
      if (existsSync(file)) expect(readFileSync(file, "utf8"), file).not.toContain("ECHO_PLUS_PREVIEW");
    }
  });
});

describe("what the Plus page promises", () => {
  const row = (en: string) => PLUS_TABLE.find((r) => r.en.startsWith(en))!;
  it("matches the limits the app applies", () => {
    expect(row("Rated puzzles").free).toBe(String(FREE_RATED_PER_DAY));
    expect(row("Extra word games").free).toBe(String(FREE_GAMES_PER_DAY));
    expect(row("Incense runs").free).toBe(String(FREE_RUNS_PER_DAY));
    for (const lang of ["en", "zh"] as const) {
      expect(row("Role-plays").free).toBe(String(scenesFor(lang).filter((s) => !s.plus).length));
      expect(row("Role-plays").plus).toBe(`all ${scenesFor(lang).length}`);
      expect(row("Study courses").plus).toBe(`all ${coursesFor(lang).reduce((n, c) => n + c.lines.length, 0)} lines`);
    }
    expect(row("Study courses").free).toBe(`${COURSE_PREVIEW_LINES} lines of each`);
    for (const course of courses) {
      expect(courseRun(course, false).steps).toHaveLength(COURSE_PREVIEW_LINES);
      expect(courseRun(course, true).steps).toHaveLength(course.lines.length);
    }
  });

  it("has setup steps with the same product ids", () => {
    const doc = readFileSync("docs/echo-plus.md", "utf8");
    for (const id of [PLUS_SUBSCRIPTION, PLUS_LIFETIME, "monthly", "yearly"]) expect(doc).toContain(`\`${id}\``);
  });
});
