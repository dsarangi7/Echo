import { motion, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { PLAN_COPY, PLUS_LIFETIME, PLUS_TABLE, type PlanId } from "../plus/plans";
import { platform } from "../native/platform";
import { buyPlus, managePlus, refreshPlus, restorePlus, storeName, usePlus, type PlusState } from "../plus/store";
import { useBack } from "../ui/back";
import { CatFigure } from "./CatFigure";
import { Gem } from "./Icons";
import { Both, One, Two } from "../ui/first";

const note = (store: string): Record<Exclude<PlusState["note"], "">, { en: string; zh: string }> => ({
  thanks: { en: "Thank you! Echo Plus is on.", zh: "谢谢支持！Echo Plus 已开通。" },
  pending: { en: `${store} is still taking the payment. Plus turns on when it clears.`, zh: `${store} 正在处理付款，到账后自动开通。` },
  failed: { en: `${store} could not finish that. You can try again.`, zh: `${store} 没有完成操作，可以再试一次。` },
  restored: { en: "Found your purchase. Echo Plus is on.", zh: "已找到购买记录，Echo Plus 已开通。" },
  nothing: { en: `No Echo Plus purchase on this ${store} account.`, zh: `这个 ${store} 账号没有 Echo Plus 购买记录。` },
});

/** The paper scroll that sells Echo Plus. Prices always come from the store. */
export function PlusSheet({ onClose }: { onClose: () => void }) {
  const calm = Boolean(useReducedMotion());
  const plus = usePlus();
  const store = storeName();
  const apple = platform() === "ios";
  const [pick, setPick] = useState<PlanId | null>(null);
  const panel = useRef<HTMLElement>(null);
  useBack(true, onClose);

  useEffect(() => {
    const before = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    panel.current?.focus({ preventScroll: true });
    void refreshPlus();
    return () => before?.focus({ preventScroll: true });
  }, []);

  const offer = plus.offers.find((o) => o.plan === pick) ?? plus.offers[0] ?? null;
  const bought = plus.active && !plus.preview;

  return (
    <motion.div className="plus-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} onMouseDown={onClose}>
      <section className="scroll" id="plus-sheet" role="dialog" aria-modal="true" aria-labelledby="plus-title" tabIndex={-1} ref={panel} onMouseDown={(event) => event.stopPropagation()}>
        <span className="rod" aria-hidden="true" />
        <motion.div className="scroll-paper" initial={calm ? false : { height: 0 }} animate={{ height: "auto" }} transition={{ type: "spring", stiffness: 110, damping: 20 }}>
          <div className="scroll-in">
            <button type="button" className="play-close scroll-close" id="plus-close" onClick={onClose} aria-label="Close. 关闭">
              <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
                <path d="M6 6 L18 18 M18 6 L6 18" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
              </svg>
            </button>
            <div className="scroll-head">
              <span className="scroll-gem">
                <CatFigure variant="peek" mood={bought ? "happy" : "idle"} season="scholar" />
                <Gem size={64} />
              </span>
              <h2 id="plus-title">
                <Both en="Echo Plus" zh={plus.active ? "已开通" : "整套学习"} />
              </h2>
              <p>
                <Both en="Practice stays free. Plus adds the study content." zh="练习照样免费，Plus 多了整套学习内容。" />
              </p>
            </div>

            <table className="plus-table">
              <thead>
                <tr>
                  <th scope="col">
                    <span className="sr-only">Feature 功能</span>
                  </th>
                  <th scope="col">
                    <Both en="Free" zh="免费" />
                  </th>
                  <th scope="col">Plus</th>
                </tr>
              </thead>
              <tbody>
                {PLUS_TABLE.map((row) => (
                  <tr key={row.en}>
                    <th scope="row">
                      <Both en={row.en} zh={row.zh} />
                    </th>
                    <td>{row.free}</td>
                    <td className="is-plus">{row.plus}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            {plus.note ? (
              <p className="plus-note" id="plus-note" role="status">
                <Two en={note(store)[plus.note].en} zh={note(store)[plus.note].zh} gap />
              </p>
            ) : null}

            {plus.preview ? (
              <p className="plus-note" id="plus-preview" role="status">
                <Two en="Preview build. Everything is unlocked and nothing was bought." zh="预览版：内容已全部打开，没有产生购买。" gap />
              </p>
            ) : bought ? (
              <div className="play-acts">
                {plus.product !== PLUS_LIFETIME ? (
                  <button type="button" className="act ghost" id="plus-manage" onClick={() => void managePlus()}>
                    <Two en="Manage or cancel" zh="管理或取消订阅" />
                  </button>
                ) : null}
                <button type="button" className="act primary" onClick={onClose}>
                  <Two en="Keep learning" zh="继续学习" />
                </button>
              </div>
            ) : plus.status === "ready" && offer ? (
              <>
                <div className="plans" role="radiogroup" aria-label="Plans. 方案">
                  {plus.offers.map((o) => (
                    <button key={o.plan} type="button" role="radio" aria-checked={o.plan === offer.plan} data-plan={o.plan} className={o.plan === offer.plan ? "plan on" : "plan"} onClick={() => setPick(o.plan)}>
                      <b>
                        <Both en={PLAN_COPY[o.plan].en} zh={PLAN_COPY[o.plan].zh} />
                      </b>
                      <strong>{o.price}</strong>
                      <span>
                        <Both en={PLAN_COPY[o.plan].per} zh={PLAN_COPY[o.plan].perZh} />
                      </span>
                    </button>
                  ))}
                </div>
                <button type="button" className="act primary plus-buy" id="plus-buy" disabled={plus.busy} onClick={() => void buyPlus(offer)}>
                  <Two en={<>{plus.busy ? `Opening ${store}…` : `Get Plus for ${offer.price}`}</>} zh={<>{plus.busy ? `正在打开 ${store}` : `用 ${store} 付款 · ${PLAN_COPY[offer.plan].zh}`}</>} />
                </button>
                <p className="fine">
                  <Both en={<>{apple ? "Your Apple Account is charged." : "Google Play takes the payment."} {offer.plan === "lifetime" ? "You pay once." : apple ? "It renews until you cancel, at least 24 hours before the period ends, in Settings → Apple Account → Subscriptions." : "It renews until you cancel in Google Play → Subscriptions."}</>} zh={<>{apple ? "由你的 Apple 账户付款。" : "由 Google Play 收款。"}{offer.plan === "lifetime" ? "只付一次。" : apple ? "会自动续订，可在到期前至少 24 小时，到 设置 → Apple 账户 → 订阅 中取消。" : "会自动续订，可在 Google Play → 订阅 中取消。"}</>} />
                </p>
              </>
            ) : (
              <p className="plus-note" id="plus-status" role="status">
                {plus.status === "loading" ? (
                  <>
                    <Two en={`Asking ${store}…`} zh={`正在连接 ${store}`} gap />
                  </>
                ) : plus.status === "offline" ? (
                  <>
                    <Two en={`${store} did not answer. Check the network and open this page again.`} zh={`连接不上 ${store}，请检查网络后重新打开。`} gap />
                  </>
                ) : plus.status === "closed" ? (
                  <>
                    <Two en="Echo Plus is not on sale yet. Everything free stays open." zh="Echo Plus 还没有开售，免费内容照常使用。" gap />
                  </>
                ) : (
                  <>
                    <Two en="Echo Plus is sold in the Android app, not on the website." zh="Echo Plus 在安卓应用里购买，网站不收款。" gap />
                  </>
                )}
              </p>
            )}

            {plus.status !== "web" ? (
              <p className="fine plus-legal" id="plus-legal">
                <a href="https://dsarangi7.github.io/Echo/privacy/" target="_blank" rel="noreferrer">
                  <One en="Privacy" zh="隐私政策" />
                </a>
                {apple ? (
                  <a href="https://www.apple.com/legal/internet-services/itunes/dev/stdeula/" target="_blank" rel="noreferrer">
                    <One en="Terms of use" zh="使用条款" />
                  </a>
                ) : null}
              </p>
            ) : null}
            {plus.status !== "web" && !bought && !plus.preview ? (
              <button type="button" className="quiet-link" id="plus-restore" disabled={plus.busy} onClick={() => void restorePlus()}>
                <Both en="Restore a purchase" zh="恢复购买" />
              </button>
            ) : null}
          </div>
        </motion.div>
        <span className="rod" aria-hidden="true" />
      </section>
    </motion.div>
  );
}
