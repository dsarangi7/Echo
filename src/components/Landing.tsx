import { useEffect } from "react";
import { GOALS, goalStore, startIndex, useGoals } from "../practice/goals";
import type { CatMode, Lang } from "../practice/types";
import { CatMascot } from "./CatMascot";

type Props = {
  lang: Lang;
  catMode: CatMode;
  mouth: number;
  greeting: string;
  greetingAside: string;
  onLang: (lang: Lang) => void;
  onIntroduce: () => void;
  /** Start, on the first line of the chosen goal. */
  onStart: (at: number) => void;
};

/**
 * The welcome screen: which language, and why. Each choice is written in the language its
 * reader already knows.
 */
export function Landing({ lang, catMode, mouth, greeting, greetingAside, onLang, onIntroduce, onStart }: Props) {
  const goals = useGoals();
  const goal = GOALS[lang].find((g) => g.id === goals[lang]) ?? GOALS[lang][0]!;
  const zhFirst = lang === "en";
  useEffect(() => {
    const id = requestAnimationFrame(() => {
      document.getElementById("landing-start")?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(id);
  }, []);

  return (
    <div className="landing" id="landing">
      <div className="landing-card">
        <CatMascot mode={catMode} mouth={mouth} onIntroduce={onIntroduce} label="Hear Echo. 听课猫介绍。" />
        <div className="landing-copy">
          <h1>课猫 Echo</h1>
          <p className="meow" id="greeting">
            <b className={lang === "zh" ? "pinyin" : undefined} lang={lang === "zh" ? "zh-Latn" : "en"}>
              {greeting}
            </b>
            <small lang={lang === "en" ? "zh-CN" : "en"}>{greetingAside}</small>
          </p>
        </div>
        <div className="landing-langs" role="group" aria-label="I want to learn. 我想学">
          <button type="button" id="learn-zh" className={lang === "zh" ? "on" : undefined} aria-pressed={lang === "zh"} onClick={() => { onLang("zh"); }}>
            <i aria-hidden="true">中</i>
            <b>Learn Chinese</b>
            <small>I speak English</small>
          </button>
          <button type="button" id="learn-en" className={lang === "en" ? "on" : undefined} aria-pressed={lang === "en"} onClick={() => { onLang("en"); }}>
            <i aria-hidden="true">En</i>
            <b>学英语</b>
            <small>我说中文</small>
          </button>
        </div>
        <div className="landing-goal">
          <p>{zhFirst ? "你想用来做什么？" : "What is it for?"}</p>
          <div className="goal-chips" role="group" aria-label="Goal. 目标">
            {GOALS[lang].map((g) => (
              <button key={g.id} type="button" data-goal={g.id} className={g.id === goal.id ? "goal-chip on" : "goal-chip"} aria-pressed={g.id === goal.id} onClick={() => { goalStore.edit((now) => ({ ...now, [lang]: g.id })); }}>
                {zhFirst ? g.zh : g.en}
              </button>
            ))}
          </div>
        </div>
        <button type="button" className="act primary landing-start" id="landing-start" onClick={() => onStart(startIndex(lang, goal))}>
          <b>{zhFirst ? "开始" : "Start"}</b>
          <small>{zhFirst ? "Start" : "开始"}</small>
        </button>
      </div>
    </div>
  );
}
