import { isDayKey, persisted, record } from "../ui/persist";
import type { Offer, Trial } from "./plans";

/** The day the free trial was last offered on its own. Once a day is enough. */
export const offerStore = persisted<{ day: string | null }>("echo-offer", (raw) => {
  const day = record(raw).day;
  return { day: isDayKey(day) ? day : null };
});

/** The plan whose trial to offer. The store lists a trial only for people who can still have it. */
export function trialOffer(offers: readonly Offer[]): (Offer & { trial: Trial }) | null {
  return offers.find((offer): offer is Offer & { trial: Trial } => offer.trial !== undefined) ?? null;
}

/**
 * Offer the trial after a step is cleared? Only where it can really be bought, never to
 * someone who has Plus, and once a day.
 */
export function offerNow(input: { plus: boolean; offers: readonly Offer[]; lastDay: string | null; today: string }): boolean {
  return !input.plus && input.lastDay !== input.today && trialOffer(input.offers) !== null;
}

/** "7 days", "1 month". */
export function trialLength(trial: Trial): { en: string; zh: string } {
  const { count, unit } = trial;
  const zh = { day: "天", week: "周", month: "个月", year: "年" }[unit];
  if (unit === "week") return { en: `${count * 7} days`, zh: `${count * 7} 天` };
  return { en: `${count} ${unit}${count === 1 ? "" : "s"}`, zh: `${count} ${zh}` };
}
