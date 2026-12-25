import { motion, useReducedMotion } from "framer-motion";
import { useState } from "react";
import { cardTone } from "../practice/cards";
import { byGoal, goalFor, useGoals } from "../practice/goals";
import { packs } from "../practice/packs";
import type { Lang } from "../practice/types";
import { practicePacks } from "../practice/words";
import { ToneCurve } from "../motion/ToneCurve";
import { Both, One, Two } from "../ui/first";
import { useGo } from "../ui/go";
import { CoachPanel } from "./CoachPanel";
import { Chevron } from "./Icons";

/** Lessons shown before “All lessons”. The goal decides which ones. */
const SHOWN = 6;

type Props = {
  lang: Lang;
  /** The card the learner is on. */
  index: number;
  plus: boolean;
  onLang: (lang: Lang) => void;
};

/** Everything to study: your pack, all packs, tones, the coach, role-plays and courses. */
export function LearnPanel({ lang, index, plus, onLang }: Props) {
  const go = useGo();
  const calm = Boolean(useReducedMotion());
  const goals = useGoals();
  const goal = goalFor(lang, goals[lang]);
  const pack = packs[lang];
  const item = pack[index]!;
  const sets = byGoal(practicePacks(pack), goal);
  const now = sets.find((set) => set.name === item.set) ?? sets[0]!;
  const at = index - now.at + 1;
  const [all, setAll] = useState(false);
  const pop = (i: number) => (calm ? {} : { initial: { opacity: 0, y: 18 }, animate: { opacity: 1, y: 0 }, transition: { type: "spring" as const, stiffness: 300, damping: 28, delay: i * 0.05 } });
  return (
    <div className="learn" id="learn-panel">
      <LangSwitch lang={lang} onLang={onLang} />

      <motion.button type="button" className="keep-card" id="open-practice" onClick={() => go.practice()} {...pop(0)}>
        <span className="keep-count" aria-hidden="true">
          <svg viewBox="0 0 64 64">
            <circle cx="32" cy="32" r="27" fill="none" stroke="var(--meter)" strokeWidth="6" />
            <circle cx="32" cy="32" r="27" fill="none" stroke="var(--jade)" strokeWidth="6" strokeLinecap="round" pathLength="1" strokeDasharray={`${at / now.count} 1`} transform="rotate(-90 32 32)" />
          </svg>
          <b>{at}</b>
        </span>
        <span className="keep-copy">
          <em>
            <One en="Keep going" zh="继续练" />
          </em>
          <Two en={now.name} zh={now.zhSet} />
          <span className="keep-line" lang={lang === "en" ? "en-US" : "zh-CN"}>
            {lang === "en" ? item.en : item.zh}
          </span>
        </span>
        <Chevron />
      </motion.button>

      {lang === "zh" ? (
        <motion.button type="button" className="keep-card hsk-card-link" id="open-hsk-course" onClick={() => go.hsk()} {...pop(1)}>
          <span className="hsk-badge" aria-hidden="true">
            考
          </span>
          <span className="keep-copy">
            <Two en="HSK 1" zh="考试课程" />
            <span className="keep-line">
              <One en="15 minutes a day, and a mock test." zh="每天 15 分钟，还有模拟考试。" />
            </span>
          </span>
          <Chevron />
        </motion.button>
      ) : null}

      <motion.section className="shelf" aria-label="Lessons. 课文" {...pop(1)}>
        <h2>
          <Both en="Lessons" zh="课文" />
        </h2>
        <ul className="pack-list" id="pack-list">
          {(all ? sets : sets.slice(0, SHOWN)).map((set, i) => {
            const tone = cardTone(i);
            return (
              <li key={set.name}>
                <button type="button" className={set.name === item.set ? "pack-chip on" : "pack-chip"} data-set={set.name} style={{ background: tone.bg, color: tone.ink }} onClick={() => go.practice(set.name)}>
                  <Two en={set.name} zh={set.zhSet} />
                  <span>
                    <One en={`${set.count} lines`} zh={`${set.count} 句`} />
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
        {sets.length > SHOWN ? (
          <button type="button" className="act ghost show-all" id="packs-all" aria-expanded={all} onClick={() => setAll((on) => !on)}>
            <Two en={all ? "Show fewer" : `All ${sets.length} lessons`} zh={all ? "收起" : `全部 ${sets.length} 组`} />
          </button>
        ) : null}
      </motion.section>

      {lang === "zh" ? (
        <motion.button type="button" className="keep-card tone-card" id="open-tones" onClick={() => go.puzzles("tones")} {...pop(2)}>
          <span className="tone-four" aria-hidden="true">
            {([1, 2, 3, 4] as const).map((tone) => (
              <i key={tone} data-t={tone}>
                <ToneCurve tone={tone} />
              </i>
            ))}
          </span>
          <span className="keep-copy">
            <Two en="Tone trainer" zh="声调小课" />
            <span className="keep-line">
              <One en="Four tones, ten quick questions." zh="四个声调，十道小题。" />
            </span>
          </span>
          <Chevron />
        </motion.button>
      ) : null}

      <CoachPanel lang={lang} set={item.set} plus={plus} />
    </div>
  );
}

export function LangSwitch({ lang, onLang }: { lang: Lang; onLang: (lang: Lang) => void }) {
  return (
    <div className="lang-switch learn-switch" role="group" aria-label="I am learning. 我在学">
      <button type="button" id="lang-en" className={lang === "en" ? "on" : undefined} aria-pressed={lang === "en"} onClick={() => onLang("en")}>
        <span>English</span>
        <small>练英语</small>
      </button>
      <button type="button" id="lang-zh" className={lang === "zh" ? "on" : undefined} aria-pressed={lang === "zh"} onClick={() => onLang("zh")}>
        <span>中文</span>
        <small>Chinese</small>
      </button>
    </div>
  );
}
