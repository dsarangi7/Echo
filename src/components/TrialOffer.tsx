import { useEffect } from "react";
import { platform } from "../native/platform";
import { buyPlus, usePlus } from "../plus/store";
import { buyLabel, terms } from "../plus/terms";
import { trialLength, trialOffer } from "../plus/trial";
import { One } from "../ui/first";
import { CatFigure } from "./CatFigure";
import { Sheet } from "./home/PlaySheet";
import { Gem } from "./Icons";

type Props = { onClose: () => void; onPlans: () => void };

/** The free start of Echo Plus, offered after a cleared step and when the day's puzzles are done. */
export function TrialOffer({ onClose, onPlans }: Props) {
  const plus = usePlus();
  const offer = trialOffer(plus.offers);
  const bought = plus.active;
  useEffect(() => {
    if (!offer && !bought) onClose();
  }, [bought, offer, onClose]);
  if (bought) {
    return (
      <Sheet id="trial-offer" en="Echo Plus is on" zh="Echo Plus 已开通" onClose={onClose}>
        <div className="trial-card">
          <TrialArt happy />
          <p>
            <One en="Thank you! No more limits. Enjoy the walk." zh="谢谢！从现在起不限次数，慢慢走吧。" />
          </p>
          <button type="button" className="press is-red" id="trial-done" onClick={onClose}>
            <One en="Keep going" zh="继续" />
          </button>
        </div>
      </Sheet>
    );
  }
  if (!offer) return null;
  const free = trialLength(offer.trial);
  const label = buyLabel(offer);
  const small = terms(offer);
  return (
    <Sheet id="trial-offer" en={`Echo Plus, ${free.en} free`} zh={`Echo Plus 免费试用 ${free.zh}`} onClose={onClose}>
      <div className="trial-card">
        <TrialArt />
        <ul className="trial-list">
          <li>
            <One en="Puzzles and word games without a daily limit" zh="解题和单词游戏，每天不限次数" />
          </li>
          <li>
            <One en="Every role-play and every study course" zh="全部情景对话和全部学习课程" />
          </li>
          <li>
            <One en="The cat's whole wardrobe" zh="课猫的整个衣柜" />
          </li>
        </ul>
        {plus.note === "failed" || plus.note === "pending" ? (
          <p className="plus-note" role="status">
            {plus.note === "failed" ? <One en="That did not work. Nothing was charged. You can try again." zh="没有成功，也没有扣款。可以再试一次。" /> : <One en="The store is still working on it. Plus turns on by itself." zh="商店还在处理，完成后会自动开通。" />}
          </p>
        ) : null}
        <button type="button" className="press is-red" id="trial-buy" disabled={plus.busy} onClick={() => void buyPlus(offer)}>
          <One en={label.en} zh={label.zh} />
        </button>
        <p className="fine" id="trial-terms">
          <One en={small.en} zh={small.zh} />
        </p>
        <div className="trial-more">
          <button type="button" className="quiet-link" id="trial-later" onClick={onClose}>
            <One en="Not now" zh="以后再说" />
          </button>
          <button type="button" className="quiet-link" id="trial-plans" onClick={onPlans}>
            <One en="See all plans" zh="查看全部方案" />
          </button>
        </div>
        <PlusLegal />
      </div>
    </Sheet>
  );
}

function TrialArt({ happy = false }: { happy?: boolean }) {
  return (
    <span className="scroll-gem">
      <CatFigure variant="peek" mood={happy ? "happy" : "idle"} season="scholar" />
      <Gem size={64} />
    </span>
  );
}

/** Both stores want these within reach of a buy button. */
export function PlusLegal() {
  return (
    <p className="fine plus-legal" id="plus-legal">
      <a href="https://dsarangi7.github.io/Echo/privacy/" target="_blank" rel="noreferrer">
        <One en="Privacy" zh="隐私政策" />
      </a>
      {platform() === "ios" ? (
        <a href="https://www.apple.com/legal/internet-services/itunes/dev/stdeula/" target="_blank" rel="noreferrer">
          <One en="Terms of use" zh="使用条款" />
        </a>
      ) : null}
    </p>
  );
}
