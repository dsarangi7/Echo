import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useState } from "react";
import { useCoach } from "../coach/store";
import { IncenseTimer } from "../motion/IncenseTimer";
import { RollNumber } from "../motion/RollNumber";
import type { Lang } from "../practice/types";
import { usePracticeStreak } from "../practice/usePracticeSignals";
import { FREE_RATED_PER_DAY, dailyChain, dailyDone, nextRank, rankFor, ratedLeft, runsLeft, todayKey, useAllPuzzles } from "../puzzles/store";
import { SEALS, earnedSeals } from "../ui/seals";
import { SealMark } from "./SealMark";
import { PuzzlePlay, type PuzzleMode } from "./play/PuzzlePlay";

type Props = { lang: Lang; plus: boolean; onPlus: () => void };

export function PuzzlePanel({ lang, plus, onPlus }: Props) {
  const calm = Boolean(useReducedMotion());
  const all = useAllPuzzles();
  const record = all[lang];
  const coach = useCoach();
  const streak = usePracticeStreak();
  const [mode, setMode] = useState<PuzzleMode | null>(null);
  const today = todayKey();
  const [, month, date] = today.split("-").map(Number);
  const rank = rankFor(record.rating);
  const next = nextRank(record.rating);
  const share = next ? (record.rating - rank.from) / (next.from - rank.from) : 1;
  const done = dailyDone(record, today);
  const chain = dailyChain(record.dailyDays, today);
  const left = ratedLeft(record, today, plus);
  const runs = runsLeft(record, today, plus);
  const mine = new Set(earnedSeals({ streak, puzzles: all, coach }));
  const pop = (i: number) => (calm ? {} : { initial: { opacity: 0, y: 18 }, animate: { opacity: 1, y: 0 }, transition: { type: "spring" as const, stiffness: 300, damping: 28, delay: i * 0.05 } });

  return (
    <div className="play" id="puzzle-panel">
      <motion.button type="button" className="daily-card" id="open-daily" onClick={() => setMode("daily")} {...pop(0)}>
        <span className="tearoff" aria-hidden="true">
          <i>{month}月</i>
          <b>{date}</b>
          {done ? <em>完成</em> : null}
        </span>
        <span className="daily-copy">
          <b>Daily puzzle</b>
          <small>每日一题</small>
          <span>
            {done ? "Done for today. A new one comes at midnight, Beijing time." : "One line: hear it, build it, say it."}
            <small>{done ? "今天完成了，北京时间零点换新题。" : "一句话：听、排、说。"}</small>
          </span>
          {chain > 0 ? (
            <span className="chain" id="home-chain">
              {chain} {chain === 1 ? "day" : "days"} in a row <small>连续 {chain} 天</small>
            </span>
          ) : null}
        </span>
        <Go />
      </motion.button>

      <motion.section className="rank-card" aria-label="Puzzle rating. 等级分" {...pop(1)}>
        <div className="rank-seal" aria-hidden="true">
          <svg viewBox="0 0 120 120">
            <circle cx="60" cy="60" r="52" fill="none" stroke="var(--meter)" strokeWidth="7" />
            <motion.circle
              cx="60"
              cy="60"
              r="52"
              fill="none"
              stroke="var(--seal)"
              strokeWidth="7"
              strokeLinecap="round"
              transform="rotate(-90 60 60)"
              initial={calm ? false : { pathLength: 0 }}
              animate={{ pathLength: Math.max(0.02, share) }}
              transition={{ duration: 0.9, ease: "easeOut" }}
            />
            <text x="60" y="80" textAnchor="middle" fontSize="56" fontWeight="700" fill="var(--text)" fontFamily="'Echo Serif SC', serif">
              {rank.zh}
            </text>
          </svg>
        </div>
        <div className="rank-copy">
          <p className="rank-num">
            <RollNumber value={record.rating} id="home-rating" />
          </p>
          <p className="rank-name">
            {rank.en} <small>{rank.zh}级</small>
          </p>
          <p className="rank-next">
            {next ? `${next.from - record.rating} to ${next.en}` : "The top rank"} <small>{next ? `离${next.zh}级还差 ${next.from - record.rating} 分` : "最高级"}</small>
          </p>
        </div>
        <div className="rank-act">
          <button type="button" className="act primary" id="open-rated" onClick={() => setMode("rated")}>
            <b>Solve puzzles</b>
            <small>开始解题</small>
          </button>
          <p className="left-note" id="home-left">
            {plus ? "No limit 不限题数" : `${left} of ${FREE_RATED_PER_DAY} free today 今天还有 ${left} 题`}
          </p>
        </div>
      </motion.section>

      <motion.button type="button" className="run-card" id="open-run" onClick={() => setMode("run")} {...pop(2)}>
        <span className="run-copy">
          <b>One incense</b>
          <small>一炷香</small>
          <span>
            Three minutes, three misses.
            <small>三分钟，错三次就结束。</small>
          </span>
          <span className="run-best">
            {record.runBest > 0 ? `Best ${record.runBest} 最好 ${record.runBest}` : "No score yet 还没有成绩"} · {plus ? "no limit 不限" : runs > 0 ? "1 free today 今天可玩一次" : "back tomorrow 明天再来"}
          </span>
        </span>
        <IncenseTimer left={0.86} label="Incense" />
        <Go />
      </motion.button>

      <motion.section className="album" id="seal-album" aria-label="Seal album. 印章册" {...pop(3)}>
        <h2>
          Seal album <small>印章册</small>
          <span className="album-count" id="album-count">
            {mine.size}/{SEALS.length}
          </span>
        </h2>
        <ul>
          {SEALS.map((seal) => {
            const got = mine.has(seal.id);
            return (
              <li key={seal.id} className={got ? "got" : undefined} data-seal={seal.id}>
                <SealMark mark={seal.mark} round={seal.round} empty={!got} />
                <b>{seal.en}</b>
                <small>{seal.zh}</small>
              </li>
            );
          })}
        </ul>
      </motion.section>

      <AnimatePresence>
        {mode ? <PuzzlePlay key={mode} mode={mode} lang={lang} plus={plus} onClose={() => setMode(null)} onPlus={onPlus} /> : null}
      </AnimatePresence>
    </div>
  );
}

function Go() {
  return (
    <svg className="go" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
      <path d="M9 5 L16 12 L9 19" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
