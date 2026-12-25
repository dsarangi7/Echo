import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { toAppleOffers, toOffers, trialIn, zeroPrice, type StoreProduct } from "../src/plus/plans";
import { buyLabel, terms } from "../src/plus/terms";
import { offerNow, trialLength, trialOffer } from "../src/plus/trial";
import { REGION_STEPS, STEP_PUZZLES, across, hanNumber, isGate, placeOf, regionOf, stepsAround } from "../src/puzzles/trail";

describe("the puzzle trail", () => {
  it("moves one step for every four right answers, and never back", () => {
    expect(placeOf({ solved: 0 })).toEqual({ step: 1, done: 0 });
    expect(placeOf({ solved: 3 })).toEqual({ step: 1, done: 3 });
    expect(placeOf({ solved: STEP_PUZZLES })).toEqual({ step: 2, done: 0 });
    let last = 0;
    for (let solved = 0; solved < 400; solved++) {
      const { step } = placeOf({ solved });
      expect(step).toBeGreaterThanOrEqual(last);
      last = step;
    }
  });
  it("reaches a new region every twelve steps, and starts over after the last", () => {
    expect([1, 12, 13, 25, 37, 49, 61].map((step) => regionOf(step).id)).toEqual(["tea", "tea", "bamboo", "water", "wall", "snow", "tea"]);
    expect([1, 2, 12, 13].map(isGate)).toEqual([true, false, false, true]);
    expect(regionOf(REGION_STEPS + 1).id).toBe("bamboo");
  });
  it("draws from step 1 at the start, and keeps every stone on the screen", () => {
    expect(stepsAround(1)[0]).toBe(1);
    expect(stepsAround(40)).toContain(40);
    for (const step of stepsAround(40)) {
      expect(across(step)).toBeGreaterThan(18);
      expect(across(step)).toBeLessThan(82);
    }
  });
  it("counts in Chinese on the seal", () => {
    expect([4, 10, 14, 20, 25, 99, 100, 105, 110, 120, 999, 1000].map(hanNumber)).toEqual(["四", "十", "十四", "二十", "二十五", "九十九", "一百", "一百零五", "一百一十", "一百二十", "九百九十九", "1000"]);
  });
});

const free = (currencyCode: string, unit = 1, numberOfUnits = 1) => ({ price: 0, priceString: "Free", currencyCode, numberOfPeriods: 1, subscriptionPeriod: { numberOfUnits, unit } });
const plan = (identifier: string, priceString: string, more: Partial<StoreProduct> = {}): StoreProduct => ({ identifier, planIdentifier: "echo_plus", priceString, currencyCode: "INR", offerToken: `base-${identifier}`, offerId: null, introductoryPrice: null, ...more });

describe("the free trial", () => {
  const base = [plan("monthly", "₹199.00"), plan("yearly", "₹1,499.00")];
  const week = plan("yearly", "₹1,499.00", { offerId: "week", offerToken: "trial", introductoryPrice: free("INR") });

  it("is zero in the shopper's own currency", () => {
    expect(zeroPrice("INR", "Free", "en-IN")).toBe("₹0.00");
    expect(zeroPrice("CNY", "Free", "zh-CN")).toBe("¥0.00");
    expect(zeroPrice("USD", "Free", "en-US")).toBe("$0.00");
    expect(zeroPrice("JPY", "Free", "ja-JP")).toMatch(/^[¥￥]0$/);
    expect(zeroPrice(undefined, "Free")).toBe("Free");
    expect(zeroPrice("not a currency", "Free")).toBe("Free");
  });
  it("is offered on Android only when Google lists it, and buys exactly that offer", () => {
    expect(trialOffer(toOffers(base, []))).toBeNull();
    const offers = toOffers([...base, week], []);
    expect(offers).toHaveLength(2);
    expect(trialOffer(offers)).toMatchObject({ plan: "yearly", price: "₹1,499.00", offerToken: "trial", trial: { count: 1, unit: "week" } });
    expect(offers.find((offer) => offer.plan === "monthly")).toMatchObject({ offerToken: "base-monthly" });
    expect(offers.find((offer) => offer.plan === "monthly")!.trial).toBeUndefined();
  });
  it("leaves reduced prices out, because the page explains only free ones", () => {
    const half = plan("yearly", "₹1,499.00", { offerId: "half", offerToken: "half", introductoryPrice: { ...free("INR"), price: 749 } });
    expect(trialIn(half)).toBeUndefined();
    expect(toOffers([...base, half], []).find((offer) => offer.plan === "yearly")).toMatchObject({ offerToken: "base-yearly" });
  });
  it("is offered on an iPhone only to people Apple would give it to", () => {
    const apple = (introEligibility: number) => toAppleOffers([{ identifier: "echo_plus_yearly", priceString: "$29.99", currencyCode: "USD", introductoryPrice: free("USD", 0, 7), introEligibility }]);
    expect(trialOffer(apple(2))).toMatchObject({ trial: { count: 7, unit: "day" } });
    expect(trialOffer(apple(1))).toBeNull();
    expect(trialOffer(apple(0))).toBeNull();
  });
  it("comes once a day, and never to someone who has Plus", () => {
    const offers = toOffers([...base, week], []);
    const today = "2026-12-25";
    expect(offerNow({ plus: false, offers, lastDay: null, today })).toBe(true);
    expect(offerNow({ plus: false, offers, lastDay: today, today })).toBe(false);
    expect(offerNow({ plus: false, offers, lastDay: "2026-12-24", today })).toBe(true);
    expect(offerNow({ plus: true, offers, lastDay: null, today })).toBe(false);
    expect(offerNow({ plus: false, offers: toOffers(base, []), lastDay: null, today })).toBe(false);
  });
  it("always says how long, what it costs afterwards, and how to stop", () => {
    const offer = trialOffer(toOffers([...base, week], []))!;
    expect(trialLength(offer.trial)).toEqual({ en: "7 days", zh: "7 天" });
    expect(trialLength({ count: 1, unit: "month", zero: "" })).toEqual({ en: "1 month", zh: "1 个月" });
    for (const said of Object.values(terms(offer))) expect(said).toContain("₹1,499.00");
    expect(terms(offer).en).toMatch(/^7 days for .*Then ₹1,499\.00 each year until you cancel\. Cancel any time/);
    expect(terms(offer).zh).toMatch(/自动续订.*取消/);
    expect(buyLabel(offer).en).toMatch(/^Try for /);
    expect(buyLabel(toOffers(base, [])[0]!).en).toBe("Get Plus for ₹1,499.00");
    // The terms stand right under the button.
    const page = readFileSync("src/components/TrialOffer.tsx", "utf8");
    expect(page.indexOf('id="trial-buy"')).toBeLessThan(page.indexOf('id="trial-terms"'));
  });
});
