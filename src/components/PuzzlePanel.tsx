import { motion, useReducedMotion } from "framer-motion";
import { IncenseTimer } from "../motion/IncenseTimer";
import { RollNumber } from "../motion/RollNumber";
import type { Lang } from "../practice/types";
import { FREE_GAMES_PER_DAY, dailyMark, extraLeft, gameChain, useGames } from "../games/store";
import { GAMES } from "../games/types";
import { FREE_RATED_PER_DAY, dailyChain, dailyDone, nextRank, rankFor, ratedLeft, runsLeft, todayKey, useAllPuzzles } from "../puzzles/store";
import { placeOf, regionOf } from "../puzzles/trail";
import { Both, One, Two } from "../ui/first";
import { useGo } from "../ui/go";
import { GameArt } from "./Icons";
import { StepDots } from "./play/TrailPlay";
import { SealAlbum } from "./SealAlbum";

type Props = { lang: Lang; plus: boolean };

export function PuzzlePanel({ lang, plus }: Props) {
  const go = useGo();
  const games = useGames();
  const calm = Boolean(useReducedMotion());
  const all = useAllPuzzles();
  const record = all[lang];
  const today = todayKey();
  const [, month, date] = today.split("-").map(Number);
  const place = placeOf(record);
  const rank = rankFor(record.rating);
  const next = nextRank(record.rating);
  const share = next ? (record.rating - rank.from) / (next.from - rank.from) : 1;
  const done = dailyDone(record, today);
  const chain = dailyChain(record.dailyDays, today);
  const left = ratedLeft(record, today, plus);
  const runs = runsLeft(record, today, plus);
  const pop = (i: number) => (calm ? {} : { initial: { opacity: 0, y: 18 }, animate: { opacity: 1, y: 0 }, transition: { type: "spring" as const, stiffness: 300, damping: 28, delay: i * 0.05 } });

  return (
    <div className="play" id="puzzle-panel">
      <motion.button type="button" className="daily-card" id="open-daily" onClick={() => go.puzzles("daily")} {...pop(0)}>
        <span className="tearoff" aria-hidden="true">
          <i>{month}月</i>
          <b>{date}</b>
          {done ? <em>完成</em> : null}
        </span>
        <span className="daily-copy">
          <Two en="Daily puzzle" zh="每日一题" />
          <span>
            <Both en={done ? "Done for today. A new one comes at midnight." : "One line: hear it, build it, say it."} zh={done ? "今天完成了，零点换新题。" : "一句话：听、排、说。"} />
          </span>
          {chain > 0 ? (
            <span className="chain" id="home-chain">
              <Both en={<>{chain} {chain === 1 ? "day" : "days"} in a row</>} zh={<>连续 {chain} 天</>} />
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
            <Both en={rank.en} zh={<>{rank.zh}级</>} />
          </p>
          <p className="rank-next">
            <Both en={next ? `${next.from - record.rating} to ${next.en}` : "The top rank"} zh={next ? `离${next.zh}级还差 ${next.from - record.rating} 分` : "最高级"} />
          </p>
        </div>
        <div className="rank-act">
          <p className="trail-line" id="home-step">
            <StepDots done={place.done} />
            <One en={`Step ${place.step} · ${regionOf(place.step).en}`} zh={`第 ${place.step} 步 · ${regionOf(place.step).zh}`} />
          </p>
          <button type="button" className="act primary" id="open-rated" onClick={() => go.puzzles("rated")}>
            <Two en="Solve puzzles" zh="开始解题" />
          </button>
          <p className="left-note" id="home-left">
            {plus ? <One en="No limit" zh="不限题数" /> : <One en={`${left} of ${FREE_RATED_PER_DAY} free today`} zh={`今天还有 ${left} 题免费`} />}
          </p>
        </div>
      </motion.section>

      <motion.section className="shelf" aria-label="Word games. 单词游戏" {...pop(2)}>
        <h2>
          <Both en="Word games" zh="单词游戏" />
        </h2>
        <ul className="game-list" id="game-list">
          {GAMES.map((game) => {
            const mark = game.id === "families" || game.id === "ink" ? dailyMark(games[lang], game.id, today) : null;
            const daily = game.id === "families" || game.id === "ink";
            const chain = game.id === "families" || game.id === "ink" ? gameChain(games[lang], game.id, today) : 0;
            return (
              <li key={game.id}>
                <button type="button" className="game-card" id={`open-${game.id}`} onClick={() => go.game({ game: game.id, daily: daily && !mark })}>
                  <GameArt id={game.id} />
                  <span className="game-copy">
                    <Two en={game.en} zh={game.zh} />
                    <span>
                      <Both en={game.how} zh={game.zhHow} />
                    </span>
                  </span>
                  {daily ? (
                    <span className={mark ? "card-note" : "card-note is-new"}>
                      {mark ? <One en={`${chain} in a row`} zh={`连续 ${chain} 天`} /> : <One en="New today" zh="今日新题" />}
                    </span>
                  ) : null}
                </button>
              </li>
            );
          })}
        </ul>
        <p className="left-note" id="games-left">
          {plus ? <One en="No limit" zh="不限次数" /> : <One en={`${extraLeft(games, today, plus)} of ${FREE_GAMES_PER_DAY} extra games left today. Daily games and challenges are always free.`} zh={`今天还能多玩 ${extraLeft(games, today, plus)} 局。每日题和好友挑战一直免费。`} />}
        </p>
      </motion.section>

      <motion.button type="button" className="run-card" id="open-run" onClick={() => go.puzzles("run")} {...pop(3)}>
        <span className="run-copy">
          <Two en="One incense" zh="一炷香" />
          <span>
            <Both en="Three minutes, three misses." zh="三分钟，错三次就结束。" />
          </span>
          <span className="run-best">
            <One en={record.runBest > 0 ? `Best ${record.runBest}` : "No score yet"} zh={record.runBest > 0 ? `最好 ${record.runBest}` : "还没有成绩"} /> · <One en={plus ? "no limit" : runs > 0 ? "1 free today" : "back tomorrow"} zh={plus ? "不限次数" : runs > 0 ? "今天可玩一次" : "明天再来"} />
          </span>
        </span>
        <IncenseTimer left={0.86} label="Incense" />
        <Go />
      </motion.button>

      <motion.div {...pop(4)}>
        <SealAlbum />
      </motion.div>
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
