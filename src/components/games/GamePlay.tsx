import { motion } from "framer-motion";
import { useCallback, useEffect, useRef, useState } from "react";
import { findMatch, playDuel, sendDuel, useCommunity, useProfile } from "../../friends/account";
import { explain } from "../../friends/api";
import { catResult } from "../../friends/cat";
import { saveDuel, type Duel } from "../../friends/duels";
import { scoreText } from "../../friends/share";
import { lessonSeed } from "../../games/lesson";
import { PAIRS_MS } from "../../games/pairs";
import { afterExtra, afterGame, dailyMark, dailySeed, extraLeft, freshSeed, gameChain, gameStore, useGames } from "../../games/store";
import { clock, compare, gameInfo, type GameResult, type Verdict } from "../../games/types";
import { InkBurst } from "../../motion/InkBurst";
import { RollNumber } from "../../motion/RollNumber";
import type { Lang } from "../../practice/types";
import { todayKey } from "../../puzzles/store";
import { buzz, stampSound } from "../../ui/feedback";
import { Both, One, Two } from "../../ui/first";
import { useGo, type GameStart } from "../../ui/go";
import { ChainLine } from "../ChainLine";
import { Face } from "../Critter";
import { GameArt } from "../Icons";
import { Stage } from "../play/Stage";
import { FamiliesGame } from "./FamiliesGame";
import { InkGame } from "./InkGame";
import { LessonGame } from "./LessonGame";
import { PairsGame } from "./PairsGame";
import { ShareBox } from "./ShareBox";

type Props = { start: GameStart; lang: Lang; set: string; plus: boolean; onClose: () => void };

/** Does this game use up one of today's free extra games? Daily games, challenges and speaking never do. */
function costs(start: GameStart): boolean {
  return start.game !== "lesson" && !start.daily && !start.duel && !start.to && !start.open;
}

export function GamePlay({ start: first, lang: learning, set, plus, onClose }: Props) {
  const go = useGo();
  const [start, setStart] = useState(first);
  const lang = start.duel?.lang ?? learning;
  const today = todayKey();
  const games = useGames();
  const book = games[lang];
  const info = gameInfo(start.game);
  const [phase, setPhase] = useState<"ready" | "on" | "over">("ready");
  const [round, setRound] = useState(0);
  const makeSeed = useCallback((from: GameStart) => (from.duel ? from.duel.seed : from.daily ? dailySeed(today) : from.game === "lesson" ? lessonSeed(from.set ?? set, freshSeed()) : freshSeed()), [set, today]);
  const [seed, setSeed] = useState(() => makeSeed(first));
  const [result, setResult] = useState<GameResult | null>(null);
  const [live, setLive] = useState({ points: 0, left: PAIRS_MS });
  const [best] = useState(book.pairsBest);
  const done = start.daily && (start.game === "families" || start.game === "ink") ? dailyMark(book, start.game, today) : null;
  const free = !costs(start) || extraLeft(games, today, plus) > 0;

  const begin = () => {
    if (costs(start) && !plus) gameStore.edit((s) => afterExtra(s, today));
    setResult(null);
    setLive({ points: 0, left: PAIRS_MS });
    setPhase("on");
  };
  const again = () => {
    const next: GameStart = { game: start.game, set: start.set, cat: start.cat };
    setStart(next);
    setSeed(makeSeed(next));
    setRound((n) => n + 1);
    setPhase("ready");
  };
  const finish = useCallback(
    (got: GameResult) => {
      gameStore.edit((s) => afterGame(s, lang, start.game, got, start.daily ? today : null));
      setResult(got);
      setPhase("over");
      stampSound();
      buzz("stamp");
    },
    [lang, start, today],
  );
  const onPairs = useCallback((points: number, left: number) => setLive({ points, left }), []);
  const onLesson = useCallback((points: number) => setLive({ points, left: 0 }), []);

  return (
    <Stage
      id="game-play"
      label={`${info.en}. ${info.zh}`}
      onClose={onClose}
      top={
        phase === "on" && start.game === "pairs" ? (
          <span className={live.left < 10_000 ? "game-clock is-low" : "game-clock"} role="timer" aria-label={`${clock(live.left)} left. 还剩 ${clock(live.left)}`}>
            <i style={{ width: `${(live.left / PAIRS_MS) * 100}%` }} />
            <b>{clock(live.left)}</b>
          </span>
        ) : (
          <p className="play-name">
            <Two en={info.en} zh={info.zh} gap />
          </p>
        )
      }
      side={
        phase === "on" && (start.game === "pairs" || start.game === "lesson") ? (
          <span className="run-score" id="game-score">
            <RollNumber value={live.points} />
          </span>
        ) : null
      }
    >
      {phase === "ready" ? (
        <motion.section className="end-card game-intro" key={`ready-${round}`} initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}>
          <GameArt id={start.game} className="game-art is-big" />
          <h2>
            <Both en={info.en} zh={info.zh} />
          </h2>
          <p>
            <Both en={info.how} zh={info.zhHow} />
          </p>
          <Against start={start} />
          {start.daily ? (
            <p className="left-note">
              <Both en="Everyone gets the same one today." zh="今天大家玩的是同一题。" />
            </p>
          ) : null}
          {free ? (
            <button type="button" className="act primary" id="game-begin" onClick={begin}>
              <Two en="Begin" zh="开始" />
            </button>
          ) : (
            <>
              <p id="game-none-left">
                <Both en="Today's free extra games are used up. Daily games and challenges from friends stay open." zh="今天的免费加玩用完了。每日题和好友的挑战照样能玩。" />
              </p>
              <div className="play-acts">
                <button type="button" className="act ghost" onClick={go.plus}>
                  <Two en="Echo Plus" zh="不限次数" />
                </button>
                <button type="button" className="act primary" onClick={onClose}>
                  <Two en="Done" zh="好的" />
                </button>
              </div>
            </>
          )}
          {done ? (
            <p className="left-note">
              <Both en="You finished today's already. Playing again does not change the result." zh="今天的已经完成了，再玩一次不改变成绩。" />
            </p>
          ) : null}
        </motion.section>
      ) : null}

      {phase === "on" ? (
        start.game === "pairs" ? (
          <PairsGame key={seed} lang={lang} seed={seed} onDone={finish} onScore={onPairs} />
        ) : start.game === "families" ? (
          <FamiliesGame key={seed} lang={lang} seed={seed} onDone={finish} />
        ) : start.game === "ink" ? (
          <InkGame key={seed} lang={lang} seed={seed} onDone={finish} />
        ) : (
          <LessonGame key={seed} lang={lang} seed={seed} onDone={finish} onScore={onLesson} />
        )
      ) : null}

      {phase === "over" && result ? (
        <Over key={`over-${round}`} start={start} lang={lang} seed={seed} result={result} best={best} onAgain={again} onClose={onClose} />
      ) : null}
    </Stage>
  );
}

/** Who you are playing, before the start. Their score stays a secret. */
function Against({ start }: { start: GameStart }) {
  const mine = useProfile().avatar;
  const them = start.duel?.them ?? (start.cat ? { name: "Echo", avatar: "cat" as const } : null);
  if (start.to) {
    return (
      <p className="left-note">
        <Both en={`Play first. Then it goes to ${start.to.name}.`} zh={`你先玩，然后发给 ${start.to.name}。`} />
      </p>
    );
  }
  if (start.open) {
    return (
      <p className="left-note">
        <Both en="Nobody is waiting right now. Play first, and the next person plays against you." zh="现在没人在等。你先玩，下一个人来和你比。" />
      </p>
    );
  }
  if (!them) return null;
  return (
    <div className="versus">
      <span>
        <Face kind={mine} size={64} still={false} />
        <small>
          <One en="You" zh="你" />
        </small>
      </span>
      <b>vs</b>
      <span>
        <Face kind={them.avatar} size={64} still={false} />
        <small>{start.cat ? <One en="Echo the cat" zh="课猫" /> : them.name}</small>
      </span>
    </div>
  );
}

const SAY: Record<Verdict, { en: string; zh: string }> = {
  win: { en: "You win!", zh: "你赢了！" },
  lose: { en: "So close!", zh: "差一点！" },
  draw: { en: "A draw!", zh: "打平了！" },
};

function Over({ start, lang, seed, result, best, onAgain, onClose }: { start: GameStart; lang: Lang; seed: string; result: GameResult; best: number; onAgain: () => void; onClose: () => void }) {
  const games = useGames();
  const mine = useProfile();
  const community = useCommunity();
  const today = todayKey();
  const [sharing, setSharing] = useState(false);
  const [note, setNote] = useState<{ en: string; zh: string } | null>(null);
  const [duel, setDuel] = useState<Duel | null>(start.duel ?? null);
  const [theirs, setTheirs] = useState<GameResult | null>(() => (start.cat ? catResult(start.game, seed, best) : start.duel?.via === "code" ? start.duel.theirs : null));
  const [sent, setSent] = useState(false);
  const ran = useRef(false);

  // Hand the result in, once.
  useEffect(() => {
    if (ran.current) return;
    ran.current = true;
    if (start.duel?.via === "code") setDuel(saveDuel({ ...start.duel, mine: result }));
    if (start.serverId) {
      void playDuel(start.serverId, result).then((err) => (err ? setNote(explain(err)) : setSent(true)));
    }
    if (start.open) {
      void sendDuel(null, start.game, lang, seed, result).then((err) => setNote(err ? explain(err) : { en: "Your challenge is open. Someone near your level can take it.", zh: "挑战已经挂出去了，等水平相近的人来应战。" }));
    }
    if (start.to) {
      void sendDuel(start.to.id, start.game, lang, seed, result).then((err) => {
        setNote(err ? explain(err) : { en: `Sent to ${start.to!.name}.`, zh: `已发给 ${start.to!.name}。` });
        setSent(!err);
      });
    }
  }, [lang, result, seed, start]);

  // An account challenge answers with the other score.
  useEffect(() => {
    if (!start.serverId || !sent) return;
    const row = community.data?.duels.find((d) => d.id === start.serverId);
    if (row?.theirs) setTheirs(row.theirs);
  }, [community.data, sent, start.serverId]);

  const verdict = theirs ? compare(result, theirs) : null;
  const text = scoreText(start.game, result);
  const newBest = start.game === "pairs" && result.points > best;
  const chain = start.daily && (start.game === "families" || start.game === "ink") ? gameChain(games[lang], start.game, today) : 0;
  const them = start.cat ? { name: "Echo", avatar: "cat" as const } : duel?.them;
  return (
    <motion.section className="end-card game-over" id="game-over" initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: "spring", stiffness: 300, damping: 24 }}>
      <h2 id="game-verdict" className={verdict ? `verdict-${verdict}` : undefined}>
        {verdict ? <Both en={SAY[verdict].en} zh={SAY[verdict].zh} /> : newBest ? <Both en="New best!" zh="新纪录！" /> : <Both en="Well played" zh="玩得不错" />}
      </h2>
      {theirs && them ? (
        <div className="versus is-over">
          <span className={verdict === "win" ? "is-winner" : undefined}>
            <Face kind={mine.avatar} size={68} />
            <b>
              <RollNumber value={result.points} />
            </b>
            <small>
              <One en="You" zh="你" />
            </small>
          </span>
          <i>:</i>
          <span className={verdict === "lose" ? "is-winner" : undefined}>
            <Face kind={them.avatar} size={68} />
            <b id="game-theirs">
              <RollNumber value={theirs.points} />
            </b>
            <small>{start.cat ? <One en="Echo the cat" zh="课猫" /> : them.name}</small>
          </span>
        </div>
      ) : (
        <p className="big-score" id="game-points">
          <RollNumber value={result.points} />
        </p>
      )}
      <p>
        <One en={text.en} zh={text.zh} />
        {start.game !== "pairs" ? <span className="over-time"> · {clock(result.ms)}</span> : null}
      </p>
      {verdict === "draw" || (theirs && theirs.points === result.points && start.game !== "pairs") ? (
        <p className="left-note">
          <Both en={`Same points. Time: ${clock(result.ms)} and ${clock(theirs!.ms)}.`} zh={`分数一样。用时 ${clock(result.ms)} 对 ${clock(theirs!.ms)}。`} />
        </p>
      ) : null}
      {chain > 0 ? (
        <ChainLine days={chain} />
      ) : null}
      {note ? (
        <p className="play-note" role="status" id="game-note">
          <Both en={note.en} zh={note.zh} />
        </p>
      ) : null}
      {sharing ? (
        <>
          <ShareBox duel={duel?.via === "code" ? duel : null} game={start.game} lang={lang} seed={seed} result={result} onSent={(made) => setDuel(made)} />
          <button type="button" className="act ghost" id="game-done" onClick={onClose}>
            <Two en="Done" zh="好的" />
          </button>
        </>
      ) : (
        <div className="play-acts">
          {start.duel?.via === "code" ? (
            <button type="button" className="act primary" id="game-reply" onClick={() => setSharing(true)}>
              <Two en={`Tell ${start.duel.them?.name ?? "them"}`} zh="把结果发回去" />
            </button>
          ) : start.serverId || start.to || start.open ? null : (
            <button type="button" className="act primary" id="game-challenge" onClick={() => setSharing(true)}>
              <Two en="Challenge a friend" zh="挑战好友" />
            </button>
          )}
          <button type="button" className="act ghost" id="game-again" onClick={onAgain}>
            <Two en="Play again" zh="再来一局" />
          </button>
          <button type="button" className="act ghost" id="game-done" onClick={onClose}>
            <Two en="Done" zh="好的" />
          </button>
        </div>
      )}
      <InkBurst burst={verdict === "win" || newBest || (!verdict && result.points > 0) ? 1 : 0} size={1.3} />
    </motion.section>
  );
}

/** Find someone else's open challenge, or start one of your own. */
export async function openMatch(game: GameStart["game"], lang: Lang): Promise<GameStart> {
  const found = await findMatch(game, lang);
  if (!found) return { game, open: true };
  return { game, serverId: found.id, duel: { id: `a-${found.id}`, via: "account", game, lang: found.lang, seed: found.seed, from: "them", them: found.them && { name: found.them.name, avatar: found.them.avatar }, mine: null, theirs: null, day: todayKey(), counted: false } };
}

