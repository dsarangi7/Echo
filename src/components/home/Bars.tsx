import { motion, useReducedMotion } from "framer-motion";
import { useCommunity, useProfile, waitingCount } from "../../friends/account";
import { usePracticeStreak } from "../../practice/usePracticeSignals";
import { Both, One } from "../../ui/first";
import { TABS, useGo, type Tab } from "../../ui/go";
import { Face } from "../Critter";
import { BackArrow, Flame, FriendsIcon, Gem, TabIcon } from "../Icons";

export function Brand() {
  return (
    <h1 className="brand">
      <span className="brand-seal" aria-hidden="true">
        <svg viewBox="0 0 40 40" width="30" height="30">
          <rect x="1.5" y="1.5" width="37" height="37" rx="6" fill="var(--seal)" />
          <text x="20" y="18" textAnchor="middle" fontSize="13" fontWeight="700" fill="#FFF6EA" fontFamily="'Echo Serif SC', serif">课</text>
          <text x="20" y="33" textAnchor="middle" fontSize="13" fontWeight="700" fill="#FFF6EA" fontFamily="'Echo Serif SC', serif">猫</text>
        </svg>
      </span>
      <span className="brand-word">
        <span className="sr-only">课猫 </span>Echo
      </span>
    </h1>
  );
}

/** You and your streak, the name, then Plus and friends. */
export function TopBar({ plus }: { plus: boolean }) {
  const go = useGo();
  const me = useProfile();
  const streak = usePracticeStreak();
  const waiting = waitingCount(useCommunity());
  return (
    <header className="top-bar">
      <div className="top-left">
        <button type="button" className="face-button" id="open-profile" aria-label="Your profile. 我的资料" onClick={() => go.stats()}>
          <Face kind={me.avatar} size={40} />
        </button>
        <button type="button" className="streak-button" id="open-streak" aria-label={`${streak.current} days in a row. 连续 ${streak.current} 天`} onClick={() => go.stats()}>
          <Flame lit={streak.dayComplete || streak.current > 0} />
          <b>{streak.current}</b>
        </button>
      </div>
      <Brand />
      <div className="top-right">
        <button type="button" className={plus ? "icon-button is-plus" : "icon-button"} id="open-plus" aria-label={plus ? "Echo Plus is on. 已开通" : "Echo Plus. 会员"} onClick={() => go.plus()}>
          <Gem size={30} />
        </button>
        <button type="button" className="icon-button" id="open-friends" aria-label={waiting > 0 ? `Friends. ${waiting} waiting. 好友，${waiting} 条新消息` : "Friends. 好友"} onClick={() => go.friends()}>
          <FriendsIcon />
          {waiting > 0 ? <i className="badge">{waiting}</i> : null}
        </button>
      </div>
    </header>
  );
}

/** The bar over a page opened from a tab. */
export function PageBar({ id, en, zh, onBack }: { id: string; en: string; zh: string; onBack: () => void }) {
  return (
    <header className="page-bar">
      <button type="button" className="icon-button" id={`${id}-back`} aria-label="Back. 返回" onClick={onBack}>
        <BackArrow />
      </button>
      <h1>
        <Both en={en} zh={zh} />
      </h1>
    </header>
  );
}

export function BottomNav({ tab, onTab, badge }: { tab: Tab; onTab: (tab: Tab) => void; badge: number }) {
  const calm = Boolean(useReducedMotion());
  return (
    <nav className="bottom-nav" aria-label="Main. 主菜单">
      {TABS.map((item) => {
        const on = item.id === tab;
        return (
          <button key={item.id} type="button" id={`tab-${item.id}`} className={on ? "on" : undefined} aria-current={on ? "page" : undefined} onClick={() => onTab(item.id)}>
            {on ? <motion.i className="nav-ink" layoutId={calm ? undefined : "nav-ink"} transition={{ type: "spring", stiffness: 520, damping: 38 }} aria-hidden="true" /> : null}
            <motion.span className="nav-icon" animate={calm ? undefined : { y: on ? -1 : 0, scale: on ? 1.06 : 1 }} transition={{ type: "spring", stiffness: 500, damping: 20 }}>
              <TabIcon id={item.id} on={on} />
              {item.id === "more" && badge > 0 ? <i className="badge">{badge}</i> : null}
            </motion.span>
            <span className="nav-label">
              <One en={item.en} zh={item.zh} />
            </span>
          </button>
        );
      })}
    </nav>
  );
}
