import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useEffect, useMemo, useRef, useState } from "react";
import { FAMILY_COUNT, FAMILY_MISSES, FAMILY_SIZE, checkFamily, familiesPuzzle, familiesResult, type Family } from "../../games/families";
import { hushWord, sayWord } from "../../games/sound";
import type { GameResult } from "../../games/types";
import type { Lang } from "../../practice/types";
import { seeded, shuffle } from "../../puzzles/random";
import { buzz, stampSound } from "../../ui/feedback";
import { Both, Two } from "../../ui/first";

/** Seeing every meaning is allowed, and costs this much. */
const PEEK_COST = 2;

/** Four families: find four words that belong together, four times. */
export function FamiliesGame({ lang, seed, onDone }: { lang: Lang; seed: string; onDone: (result: GameResult) => void }) {
  const calm = Boolean(useReducedMotion());
  const puzzle = useMemo(() => familiesPuzzle(lang, seed), [lang, seed]);
  const [tiles, setTiles] = useState(puzzle.tiles);
  const [picked, setPicked] = useState<string[]>([]);
  const [found, setFound] = useState<Family[]>([]);
  const [misses, setMisses] = useState(0);
  const [tried, setTried] = useState<string[]>([]);
  const [note, setNote] = useState<{ en: string; zh: string } | null>(null);
  const [peek, setPeek] = useState(false);
  const [shake, setShake] = useState(0);
  const [over, setOver] = useState(false);
  const started = useRef(performance.now());
  const mixes = useRef(0);
  const wait = useRef(0);
  useEffect(
    () => () => {
      window.clearTimeout(wait.current);
      hushWord();
    },
    [],
  );

  const end = (own: number, bad: number) => {
    setOver(true);
    const result = familiesResult(own, bad, performance.now() - started.current);
    // Time to read the families before the result covers them.
    wait.current = window.setTimeout(() => onDone({ ...result, points: Math.max(0, result.points - (peek ? PEEK_COST : 0)) }), own === FAMILY_COUNT ? 1500 : 3600);
  };

  const tap = (text: string, clip: string) => {
    if (over) return;
    setNote(null);
    buzz("tick");
    if (picked.includes(text)) setPicked(picked.filter((t) => t !== text));
    else if (picked.length < FAMILY_SIZE) {
      sayWord(clip);
      setPicked([...picked, text]);
    }
  };

  const check = () => {
    const key = [...picked].sort().join("|");
    if (tried.includes(key)) {
      setNote({ en: "You tried those four already.", zh: "这四个已经试过了。" });
      return;
    }
    const { found: family, close } = checkFamily(puzzle, picked);
    if (family) {
      stampSound();
      buzz("stamp");
      const all = [...found, family];
      setFound(all);
      setTiles((now) => now.filter((tile) => !picked.includes(tile.text)));
      setPicked([]);
      if (all.length === FAMILY_COUNT) end(FAMILY_COUNT, misses);
      return;
    }
    setTried([...tried, key]);
    buzz("soft");
    setShake((n) => n + 1);
    const bad = misses + 1;
    setMisses(bad);
    setNote(close ? { en: "So close! Three of these belong together.", zh: "差一点！有三个是一家的。" } : { en: "Not one family. Try again.", zh: "不是一家人，再试试。" });
    if (bad >= FAMILY_MISSES) {
      const own = found.length;
      setPicked([]);
      setFound([...found, ...puzzle.families.filter((f) => !found.includes(f))]);
      setTiles([]);
      setNote({ en: "Here are the families.", zh: "看看都是哪几家。" });
      end(own, bad);
    }
  };

  return (
    <section className="families" id="families-board">
      <p className="puzzle-note families-ask">
        <Both en="Find four words that belong together." zh="找出是一家的四个词。" />
      </p>
      <div className="family-rows">
        <AnimatePresence initial={false}>
          {found.map((family) => {
            const place = puzzle.families.indexOf(family);
            return (
              <motion.div key={family.topic.id} className={`family-row tone-${place}`} data-family={family.topic.id} initial={calm ? false : { opacity: 0, scale: 0.92, y: 24 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ type: "spring", stiffness: 360, damping: 26 }}>
                <p>
                  <Two en={family.topic.en} zh={family.topic.zh} gap />
                </p>
                <span>
                  {family.words.map((word) => (
                    <button key={word.text} type="button" onClick={() => sayWord(word.clip)}>
                      <b lang={lang === "en" ? "en-US" : "zh-CN"}>{word.text}</b>
                      <small>{word.py ? `${word.py} · ${word.meaning}` : word.meaning}</small>
                    </button>
                  ))}
                </span>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
      {tiles.length > 0 ? (
        <motion.div className="family-grid" animate={shake > 0 && !calm ? { x: [0, -8, 8, -5, 5, 0] } : undefined} transition={{ duration: 0.36 }} key={`grid-${shake}`}>
          {tiles.map((tile) => (
            <motion.button key={tile.text} layout={!calm} type="button" className={picked.includes(tile.text) ? "family-tile is-picked" : "family-tile"} data-tile={tile.text} aria-pressed={picked.includes(tile.text)} onClick={() => tap(tile.text, tile.clip)} transition={{ type: "spring", stiffness: 420, damping: 34 }}>
              <b lang={lang === "en" ? "en-US" : "zh-CN"} className={tile.text.length > (lang === "en" ? 9 : 4) ? "is-long" : undefined}>
                {tile.text}
              </b>
              {tile.py ? <small lang="zh-Latn">{tile.py}</small> : null}
              {peek ? <em>{tile.meaning}</em> : null}
            </motion.button>
          ))}
        </motion.div>
      ) : null}
      <p className="family-note" role="status" id="family-note">
        {note ? <Both en={note.en} zh={note.zh} /> : null}
      </p>
      {over ? null : (
        <>
          <p className="family-lives" aria-label={`${FAMILY_MISSES - misses} misses left. 还能错 ${FAMILY_MISSES - misses} 次`}>
            {Array.from({ length: FAMILY_MISSES }, (_, i) => (
              <Lantern key={i} lit={i < FAMILY_MISSES - misses} />
            ))}
          </p>
          <div className="family-tools">
            <button
              type="button"
              className="slow-chip"
              id="family-mix"
              onClick={() => {
                mixes.current += 1;
                setTiles(shuffle(seeded(`${seed}:${mixes.current}`), tiles));
              }}
            >
              <Both en="Shuffle" zh="打乱" />
            </button>
            <button type="button" className="slow-chip" id="family-peek" disabled={peek} onClick={() => setPeek(true)}>
              <Both en={`Meanings −${PEEK_COST}`} zh={`看意思 −${PEEK_COST}`} />
            </button>
          </div>
          <button type="button" className="act primary puzzle-check" id="family-check" disabled={picked.length !== FAMILY_SIZE} onClick={check}>
            <Two en="These four" zh="就是这四个" />
          </button>
        </>
      )}
    </section>
  );
}

function Lantern({ lit }: { lit: boolean }) {
  return (
    <svg viewBox="0 0 24 30" width="22" height="28" aria-hidden="true" className={lit ? "lantern" : "lantern is-out"}>
      <path d="M12 1 V5 M12 23 V28 M9.5 28 h5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <ellipse cx="12" cy="14" rx="9.5" ry="8.8" />
      <path d="M8 5.6 H16 M8 22.4 H16" stroke="#E2B24A" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  );
}
