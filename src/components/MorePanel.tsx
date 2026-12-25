import { IcpLine } from "./IcpLine";
import { useState, type ReactNode } from "react";
import { useCommunity, waitingCount } from "../friends/account";
import { SITE } from "../friends/code";
import { shareText } from "../friends/share";
import type { Lang } from "../practice/types";
import { GOALS, goalStore, useGoals } from "../practice/goals";
import { Both, One, Two, useFirst } from "../ui/first";
import { useGo } from "../ui/go";
import { Chevron, FriendsIcon, Gem } from "./Icons";
import { LangSwitch } from "./LearnPanel";
import { SealMark } from "./SealMark";

/** Everything that is not a lesson or a game. */
export function MorePanel({ lang, plus, onLang, onIntro }: { lang: Lang; plus: boolean; onLang: (lang: Lang) => void; onIntro: () => void }) {
  const go = useGo();
  const first = useFirst();
  const waiting = waitingCount(useCommunity());
  const goals = useGoals();
  const [told, setTold] = useState(false);
  const invite = () =>
    void shareText(first === "zh" ? `我在用课猫 Echo 练口语，还能一起玩单词游戏：\n${SITE}` : `I practice speaking with 课猫 Echo. You can play the word games with me:\n${SITE}`).then((how) => setTold(how === "copied"));
  return (
    <div className="more" id="more-panel">
      <button type="button" className={plus ? "plus-banner is-on" : "plus-banner"} id="more-plus" onClick={go.plus}>
        <Gem size={46} />
        <span>
          <b>Echo Plus</b>
          <small>{plus ? <Both en="It is on. Thank you!" zh="已开通，谢谢支持！" /> : <Both en="Every role-play and course, and no limits on games." zh="全部情景和课程，游戏不限次数。" />}</small>
        </span>
      </button>

      <section className="more-group">
        <h2>
          <Both en="I am learning" zh="我在学" />
        </h2>
        <LangSwitch lang={lang} onLang={onLang} />
        <div className="goal-chips" role="group" aria-label="Goal. 目标">
          {GOALS[lang].map((goal) => (
            <button key={goal.id} type="button" className={goals[lang] === goal.id ? "goal-chip on" : "goal-chip"} aria-pressed={goals[lang] === goal.id} data-goal={goal.id} onClick={() => goalStore.edit((g) => ({ ...g, [lang]: goal.id }))}>
              <One en={goal.en} zh={goal.zh} />
            </button>
          ))}
        </div>
      </section>

      <ul className="more-list">
        <Row id="more-friends" icon={<FriendsIcon />} en="Friends and challenges" zh="好友和挑战" badge={waiting} onClick={() => go.friends()} />
        <Row id="more-translate" icon={<TranslateIcon />} en="Translate" zh="翻译" onClick={go.translate} />
        <Row id="more-profile" icon={<SealMark mark="印章" />} en="Profile and seals" zh="资料和印章" onClick={go.stats} />
        <Row id="more-settings" icon={<GearIcon />} en="Settings and reminder" zh="设置和提醒" onClick={go.settings} />
        <Row id="more-invite" icon={<ShareIcon />} en={told ? "Link copied" : "Tell a friend about Echo"} zh={told ? "链接已复制" : "把课猫推荐给朋友"} onClick={invite} />
        <Row id="more-intro" icon={<CatIcon />} en="Welcome screen" zh="欢迎页" onClick={onIntro} />
      </ul>
      <p className="more-foot">
        <a href={`${import.meta.env.BASE_URL}privacy/`} target="_blank" rel="noreferrer">
          <One en="Privacy" zh="隐私政策" />
        </a>
        <a href={`${import.meta.env.BASE_URL}delete-data/`} target="_blank" rel="noreferrer">
          <One en="Delete my data" zh="删除数据" />
        </a>
      </p>
      <IcpLine />
    </div>
  );
}

function Row({ id, icon, en, zh, badge = 0, onClick }: { id: string; icon: ReactNode; en: string; zh: string; badge?: number; onClick: () => void }) {
  return (
    <li>
      <button type="button" id={id} onClick={onClick}>
        <span className="more-icon">{icon}</span>
        <span className="more-label">
          <Two en={en} zh={zh} />
        </span>
        {badge > 0 ? <i className="badge">{badge}</i> : null}
        <Chevron />
      </button>
    </li>
  );
}

const stroke = { fill: "none", stroke: "currentColor", strokeWidth: 2.1, strokeLinecap: "round", strokeLinejoin: "round" } as const;

function TranslateIcon() {
  return (
    <svg viewBox="0 0 28 28" width="28" height="28" aria-hidden="true">
      <path d="M4 7 H15 M9.5 4 V7 M6 11 Q9 16 14.5 17 M13 7 Q12 14 4.5 17.5" {...stroke} />
      <path d="M14 24 L19 11.5 L24 24 M15.8 19.6 H22.2" {...stroke} />
    </svg>
  );
}
function GearIcon() {
  return (
    <svg viewBox="0 0 28 28" width="28" height="28" aria-hidden="true">
      <path d="M4 8.5 H24 M4 19.5 H24" {...stroke} />
      <circle cx="10" cy="8.5" r="3.2" {...stroke} fill="var(--card)" />
      <circle cx="18" cy="19.5" r="3.2" {...stroke} fill="var(--card)" />
    </svg>
  );
}
function ShareIcon() {
  return (
    <svg viewBox="0 0 28 28" width="28" height="28" aria-hidden="true">
      <path d="M14 4 V17 M9 8.5 L14 3.5 L19 8.5 M8 13 H5.5 V24 H22.5 V13 H20" {...stroke} />
    </svg>
  );
}
function CatIcon() {
  return (
    <svg viewBox="0 0 28 28" width="28" height="28" aria-hidden="true">
      <path d="M5 13 L6.5 4.5 L11.5 8 H16.5 L21.5 4.5 L23 13 Q24 24 14 24 Q4 24 5 13 Z M10.5 14.5 v1 M17.5 14.5 v1 M12 19 Q14 20.6 16 19" {...stroke} />
    </svg>
  );
}
