import { IcpLine } from "../IcpLine";
import { InstallTip } from "./InstallTip";
import { motion, useReducedMotion } from "framer-motion";
import { useMemo, useState, type ReactNode } from "react";
import { readMemory } from "../../coach/memory";
import { warmupRun } from "../../coach/plan";
import { useCoach } from "../../coach/store";
import { useCommunity } from "../../friends/account";
import type { Person } from "../../friends/api";
import type { AvatarId } from "../../friends/avatars";
import { codeFriends, useDuels } from "../../friends/duels";
import { dailyMark, gameChain, useGames } from "../../games/store";
import { gameInfo, type GameId } from "../../games/types";
import type { Lang } from "../../practice/types";
import { usePracticeStreak } from "../../practice/usePracticeSignals";
import { seeded } from "../../puzzles/random";
import { dailyChain, dailyDone, nextRank, rankFor, todayKey, useAllPuzzles } from "../../puzzles/store";
import { Both, One, Two } from "../../ui/first";
import { useGo } from "../../ui/go";
import { CatFigure } from "../CatFigure";
import { Face } from "../Critter";
import { Cross, Flame, GameArt } from "../Icons";

type Props = { lang: Lang; set: string };

export function HomePanel({ lang, set }: Props) {
  const go = useGo();
  const calm = Boolean(useReducedMotion());
  const today = todayKey();
  const puzzles = useAllPuzzles()[lang];
  const games = useGames();
  const book = games[lang];
  const coach = useCoach();
  const streak = usePracticeStreak();
  const community = useCommunity();
  const duels = useDuels();
  const rank = rankFor(puzzles.rating);
  const next = nextRank(puzzles.rating);
  const share = next ? (puzzles.rating - rank.from) / (next.from - rank.from) : 1;
  const chain = dailyChain(puzzles.dailyDays, today);
  const done = dailyDone(puzzles, today);
  const rise = (i: number) => (calm ? {} : { initial: { opacity: 0, y: 16 }, animate: { opacity: 1, y: 0 }, transition: { type: "spring" as const, stiffness: 300, damping: 28, delay: i * 0.05 } });

  return (
    <div className="home" id="home-panel">
      <motion.section className="rail" aria-label="Today. 今天" {...rise(0)}>
        <div className="hero-card">
          <HeroArt />
          <p className="hero-title">
            <span className="hero-rank" aria-hidden="true">
              {rank.zh}
            </span>
            <One en="Puzzles" zh="解题" />
          </p>
          <div className="hero-foot">
            <div className="hero-meter">
              <p>
                <b id="home-hero-rating">{puzzles.rating}</b>
                {puzzles.chain > 1 ? (
                  <span>
                    <Flame size={14} /> {puzzles.chain}
                  </span>
                ) : null}
              </p>
              <span className="meter" role="img" aria-label={next ? `${next.from - puzzles.rating} to ${next.en}. 离${next.zh}级还差 ${next.from - puzzles.rating} 分` : "Top rank. 最高级"}>
                <motion.i initial={calm ? false : { width: 0 }} animate={{ width: `${Math.max(6, share * 100)}%` }} transition={{ duration: 0.8, ease: "easeOut" }} />
              </span>
            </div>
            <button type="button" className="press is-red" id="home-solve" onClick={() => go.puzzles("rated")}>
              <One en="Solve!" zh="解题！" />
            </button>
          </div>
        </div>
        <SmallCard id="home-daily" art={<GameArt id="daily" />} en="Daily puzzle" zh="每日一题" note={done ? { en: `Done · ${chain} in a row`, zh: `已完成 · 连续 ${chain} 天` } : { en: "New today", zh: "今日新题" }} fresh={!done} onClick={() => go.puzzles("daily")} />
        {(["families", "ink"] as const).map((game) => {
          const mark = dailyMark(book, game, today);
          const run = gameChain(book, game, today);
          return <SmallCard key={game} id={`home-${game}`} art={<GameArt id={game} />} en={gameInfo(game).en} zh={gameInfo(game).zh} note={mark ? { en: `Done · ${run} in a row`, zh: `已完成 · 连续 ${run} 天` } : { en: "New today", zh: "今日新题" }} fresh={!mark} onClick={() => go.game({ game, daily: true })} />;
        })}
        <SmallCard id="home-warmup" art={<GameArt id="warmup" />} en="Warm-up" zh="今日热身" note={coach.warmups.includes(today) ? { en: "Done today", zh: "今天已完成" } : { en: "Five lines", zh: "五句话" }} fresh={!coach.warmups.includes(today)} onClick={() => go.run(warmupRun(lang, readMemory(), today, set))} />
      </motion.section>

      <InstallTip />

      <Match lang={lang} suggest={community.data?.suggest[0] ?? null} best={book.pairsBest} rise={rise(1)} />

      <motion.section {...rise(2)}>
        <Head en="Ratings" zh="成绩" onAll={() => go.stats()} id="ratings-all" />
        <div className="rail tiles" id="ratings">
          <Tile art={<GameArt id="rated" />} value={String(puzzles.rating)} en="Puzzles" zh="解题" onClick={() => go.puzzles("rated")} />
          <Tile art={<GameArt id="pairs" />} value={book.pairsBest > 0 ? String(book.pairsBest) : "–"} en="Quick pairs" zh="快手配对" onClick={() => go.game({ game: "pairs" })} />
          <Tile art={<GameArt id="run" />} value={puzzles.runBest > 0 ? String(puzzles.runBest) : "–"} en="One incense" zh="一炷香" onClick={() => go.puzzles("run")} />
          <Tile art={<Flame size={34} lit={streak.current > 0} />} value={String(streak.best)} en="Best streak" zh="最长连续" onClick={() => go.stats()} />
          <Tile art={<GameArt id="lesson" />} value={String(streak.completed)} en="Clear lines" zh="说对的句子" onClick={() => go.practice()} />
          <Tile art={<GameArt id="families" />} value={`${games.won}–${games.lost}`} en="Challenges" zh="挑战胜负" onClick={() => go.friends()} />
        </div>
      </motion.section>

      <motion.section {...rise(3)}>
        <FriendsRow people={community.data?.friends ?? []} codes={codeFriends(duels)} />
      </motion.section>

      <IcpLine />

      <div className="home-cta">
        <button type="button" className="press is-red play-button" id="home-play" onClick={() => go.play()}>
          <One en="Play" zh="开练" />
        </button>
      </div>
    </div>
  );
}

export function Head({ en, zh, count, onAll, id }: { en: string; zh: string; count?: number; onAll?: () => void; id?: string }) {
  return (
    <div className="row-head">
      <h2>
        <Both en={en} zh={zh} />
        {count !== undefined ? <span className="count">{count}</span> : null}
      </h2>
      {onAll ? (
        <button type="button" className="all-link" id={id} onClick={onAll}>
          <One en="View all" zh="查看全部" />
        </button>
      ) : null}
    </div>
  );
}

function SmallCard({ id, art, en, zh, note, fresh, onClick }: { id: string; art: ReactNode; en: string; zh: string; note: { en: string; zh: string }; fresh: boolean; onClick: () => void }) {
  return (
    <button type="button" className="small-card" id={id} onClick={onClick}>
      {art}
      <Two en={en} zh={zh} />
      <span className={fresh ? "card-note is-new" : "card-note"}>
        <One en={note.en} zh={note.zh} />
      </span>
    </button>
  );
}

function Tile({ art, value, en, zh, onClick }: { art: ReactNode; value: string; en: string; zh: string; onClick: () => void }) {
  return (
    <button type="button" className="tile-card" onClick={onClick}>
      <span className="tile-art">{art}</span>
      <b>{value}</b>
      <small>
        <One en={en} zh={zh} />
      </small>
    </button>
  );
}

const MATCH_GAMES: readonly GameId[] = ["pairs", "families", "ink"];

/** Someone near your level, or the cat when nobody is around. */
function Match({ lang, suggest, best, rise }: { lang: Lang; suggest: Person | null; best: number; rise: object }) {
  const go = useGo();
  const [gone, setGone] = useState(false);
  const game = useMemo(() => MATCH_GAMES[Math.floor(seeded(`match:${lang}:${todayKey()}`)() * MATCH_GAMES.length)]!, [lang]);
  if (gone) return null;
  const info = gameInfo(game);
  return (
    <motion.section {...rise}>
      <Head en="Recommended match" zh="推荐对手" />
      <div className="match-card" id="match-card">
        <span className="match-face">
          <Lattice />
          <Face kind={suggest?.avatar ?? "cat"} size={74} still={false} />
        </span>
        <div className="match-copy">
          <b>{suggest ? suggest.name : <One en="Echo the cat" zh="课猫 Echo" />}</b>
          <span>
            <One en={info.en} zh={info.zh} />
          </span>
          <em>{suggest ? <One en="Similar level" zh="水平相近" /> : best > 0 ? <One en="Plays at your level" zh="和你水平差不多" /> : <One en="Warm-up match" zh="热身赛" />}</em>
        </div>
        <button type="button" className="press is-red match-go" id="match-go" aria-label={`Play ${info.en}. 开始${info.zh}`} onClick={() => go.game(suggest ? { game, to: { id: suggest.id, name: suggest.name } } : { game, cat: true })}>
          <svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true">
            <path d="M8 5.5 L18.5 12 L8 18.5 Z" fill="currentColor" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
          </svg>
        </button>
        <button type="button" className="match-close" aria-label="Hide. 隐藏" onClick={() => setGone(true)}>
          <Cross size={16} />
        </button>
      </div>
    </motion.section>
  );
}

/** A paper-cut window lattice behind the face. */
function Lattice() {
  return (
    <svg viewBox="0 0 96 96" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="96" height="96" fill="#D9C39A" />
      <g fill="none" stroke="#B9553F" strokeWidth="3.4" opacity="0.55">
        <path d="M0 24 H96 M0 72 H96 M24 0 V96 M72 0 V96" />
        <path d="M24 24 L48 0 L72 24 L96 48 L72 72 L48 96 L24 72 L0 48 Z" />
        <rect x="34" y="34" width="28" height="28" />
      </g>
    </svg>
  );
}

function FriendsRow({ people, codes }: { people: Person[]; codes: { name: string; avatar: AvatarId; won: number; lost: number }[] }) {
  const go = useGo();
  const count = people.length + codes.length;
  return (
    <>
      <Head en="Friends" zh="好友" count={count} onAll={() => go.friends()} id="friends-all" />
      <div className="rail tiles friends-rail" id="home-friends">
        {people.slice(0, 8).map((person) => (
          <button key={person.id} type="button" className="friend-card" onClick={() => go.friends()}>
            <Face kind={person.avatar} size={74} />
            <b>{person.name}</b>
            <small>{person.streak > 0 ? <One en={`${person.streak}-day streak`} zh={`连续 ${person.streak} 天`} /> : <One en="Say hello with a game" zh="来一局打个招呼" />}</small>
          </button>
        ))}
        {codes.slice(0, 8).map((friend) => (
          <button key={friend.name} type="button" className="friend-card" onClick={() => go.friends()}>
            <Face kind={friend.avatar} size={74} />
            <b>{friend.name}</b>
            <small>
              {friend.won}–{friend.lost}
            </small>
          </button>
        ))}
        <button type="button" className="friend-card is-add" id="home-add-friend" onClick={() => go.friends("join")}>
          <span className="face add-face" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="34" height="34">
              <path d="M12 5 V19 M5 12 H19" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
            </svg>
          </span>
          <b>
            <One en={count > 0 ? "Add a friend" : "Find friends"} zh={count > 0 ? "加好友" : "找好友"} />
          </b>
          <small>
            <One en="Challenge someone" zh="发个挑战" />
          </small>
        </button>
      </div>
    </>
  );
}

/** Ink mountains, a red sun, and the cat with a word tile. */
function HeroArt() {
  return (
    <span className="hero-art-wrap" aria-hidden="true">
      <svg viewBox="0 0 360 190" preserveAspectRatio="xMidYMid slice">
        <rect width="360" height="190" fill="#24463B" />
        <circle cx="286" cy="52" r="58" fill="#D9573F" opacity="0.92" />
        <path d="M0 112 Q40 60 84 92 Q118 38 168 84 Q214 52 262 98 Q306 70 360 104 V190 H0 Z" fill="#3E6D5B" />
        <path d="M0 140 Q60 96 118 128 Q176 90 236 132 Q300 104 360 136 V190 H0 Z" fill="#2C5546" />
        <path d="M0 166 Q90 140 180 160 Q270 142 360 164 V190 H0 Z" fill="#1B362D" />
        <g stroke="#EFE4CF" strokeWidth="3" strokeLinecap="round" opacity="0.35" fill="none">
          <path d="M20 70 q16 -8 32 0 t32 0" />
          <path d="M120 34 q14 -7 28 0 t28 0" />
        </g>
        <g fill="#16302A">
          <path d="M20 190 V132 L6 142 L20 118 L10 124 L24 98 L38 124 L28 118 L42 142 L28 132 V190 Z" />
        </g>
      </svg>
      <span className="hero-cat">
        <CatFigure variant="peek" mood="idle" />
      </span>
    </span>
  );
}
