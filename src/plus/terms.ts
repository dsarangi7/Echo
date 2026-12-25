import { platform } from "../native/platform";
import { PLAN_COPY, type Offer } from "./plans";
import { trialLength } from "./trial";

const EACH = { monthly: { en: "each month", zh: "每月" }, yearly: { en: "each year", zh: "每年" }, lifetime: { en: "", zh: "" } } as const;

/** What the buy button says. */
export function buyLabel(offer: Offer): { en: string; zh: string } {
  if (offer.trial) return { en: `Try for ${offer.trial.zero}`, zh: `${offer.trial.zero} 试用` };
  return { en: `Get Plus for ${offer.price}`, zh: `开通${PLAN_COPY[offer.plan].zh}方案 ${offer.price}` };
}

/** Everything a person has to know before that button: what is charged, when, and how to stop it. */
export function terms(offer: Offer): { en: string; zh: string } {
  const apple = platform() === "ios";
  const who = apple ? { en: "Your Apple Account is charged.", zh: "由你的 Apple 账户付款。" } : { en: "Google Play takes the payment.", zh: "由 Google Play 收款。" };
  if (offer.plan === "lifetime") return { en: `${who.en} You pay once.`, zh: `${who.zh}只付一次。` };
  const stop = apple
    ? { en: "Cancel at least 24 hours before a period ends, in Settings → Apple Account → Subscriptions.", zh: "想停止时，请在到期前至少 24 小时，到 设置 → Apple 账户 → 订阅 中取消。" }
    : { en: "Cancel any time in Google Play → Subscriptions.", zh: "可随时在 Google Play → 订阅 中取消。" };
  const each = EACH[offer.plan];
  if (!offer.trial) return { en: `${who.en} ${offer.price} ${each.en} until you cancel. ${stop.en}`, zh: `${who.zh}${each.zh} ${offer.price}，会自动续订。${stop.zh}` };
  const free = trialLength(offer.trial);
  return {
    en: `${free.en} for ${offer.trial.zero}. Then ${offer.price} ${each.en} until you cancel. ${stop.en}`,
    zh: `前 ${free.zh} ${offer.trial.zero}，之后${each.zh} ${offer.price}，会自动续订。${stop.zh}`,
  };
}
