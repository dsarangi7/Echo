import { motion, useReducedMotion } from "framer-motion";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { INK_CLUE_AFTER, INK_TRIES, inkResult, inkWord, isWord, keyMarks, loadEnglish, markGuess } from "../../games/ink";
import { hushWord, sayWord } from "../../games/sound";
import type { GameResult } from "../../games/types";
import type { Lang } from "../../practice/types";
import { buzz, stampSound } from "../../ui/feedback";
import { Both, One } from "../../ui/first";

const KEYS = ["qwertyuiop", "asdfghjkl", "zxcvbnm"];

/** Ink word: seven tries at a hidden word. */
export function InkGame({ lang, seed, onDone }: { lang: Lang; seed: string; onDone: (result: GameResult) => void }) {
  const calm = Boolean(useReducedMotion());
  const target = useMemo(() => inkWord(lang, seed), [lang, seed]);
  const size = target.letters.length;
  const [tries, setTries] = useState<string[]>([]);
  const [now, setNow] = useState("");
  const [note, setNote] = useState<{ en: string; zh: string } | null>(null);
  const [shake, setShake] = useState(0);
  const [over, setOver] = useState<"won" | "lost" | null>(null);
  const started = useRef(performance.now());
  const busy = useRef(false);
  const wait = useRef(0);
  const keys = keyMarks(tries, target.letters);

  useEffect(() => {
    if (lang === "en") void loadEnglish().catch(() => undefined);
    return () => {
      window.clearTimeout(wait.current);
      hushWord();
    };
  }, [lang]);

  const refuse = (en: string, zh: string) => {
    setNote({ en, zh });
    setShake((n) => n + 1);
    buzz("soft");
  };

  const enter = useCallback(async () => {
    if (over || busy.current) return;
    if (now.length < size) return refuse(`${size} letters, please.`, `要 ${size} 个字母。`);
    if (tries.includes(now)) return refuse("You tried that one.", "这个试过了。");
    busy.current = true;
    const known = await isWord(lang, now);
    busy.current = false;
    if (!known) return refuse(lang === "en" ? "Not in the word list." : "That is not pinyin.", lang === "en" ? "词表里没有这个词。" : "这不是拼音。");
    const all = [...tries, now];
    setTries(all);
    setNow("");
    setNote(null);
    buzz("tick");
    const won = now === target.letters;
    if (!won && all.length < INK_TRIES) return;
    setOver(won ? "won" : "lost");
    if (won) {
      stampSound();
      buzz("stamp");
    }
    const result = inkResult(won, all.length, performance.now() - started.current);
    wait.current = window.setTimeout(() => sayWord(target.word.clip), 700);
    window.setTimeout(() => onDone(result), won ? 2000 : 3000);
  }, [lang, now, onDone, over, size, target, tries]);

  const type = useCallback(
    (key: string) => {
      if (over) return;
      setNote(null);
      if (key === "back") setNow((text) => text.slice(0, -1));
      else if (key === "enter") void enter();
      else setNow((text) => (text.length < size ? text + key : text));
    },
    [enter, over, size],
  );

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.key === "Backspace") type("back");
      else if (event.key === "Enter") {
        // Enter on a focused key would press that key too.
        event.preventDefault();
        type("enter");
      } else if (/^[a-z]$/i.test(event.key)) type(event.key.toLowerCase());
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [type]);

  const clue = tries.length >= INK_CLUE_AFTER || over !== null;
  return (
    <section className="ink" id="ink-board" data-size={size}>
      <p className="ink-topic">
        <Both en={`Topic: ${target.topic.en}`} zh={`主题：${target.topic.zh}`} />
      </p>
      <p className="ink-clue" id="ink-clue">
        {clue ? (
          <span>{target.word.meaning}</span>
        ) : (
          <Both en={lang === "zh" ? "Type the pinyin, without tones." : "Find the hidden English word."} zh={lang === "zh" ? "打拼音，不用声调。" : "猜出藏着的英语单词。"} />
        )}
      </p>
      <ol className="ink-rows" aria-label={`Tries. 第 ${Math.min(tries.length + 1, INK_TRIES)} 次，共 ${INK_TRIES} 次`}>
        {Array.from({ length: INK_TRIES }, (_, row) => {
          const done = tries[row];
          const text = done ?? (row === tries.length && !over ? now : "");
          const marks = done ? markGuess(done, target.letters) : null;
          return (
            <motion.li key={row === tries.length ? `now-${shake}` : row} className={done ? "is-done" : row === tries.length && !over ? "is-now" : undefined} animate={row === tries.length && shake > 0 && !calm ? { x: [0, -7, 7, -4, 0] } : undefined} transition={{ duration: 0.3 }}>
              {Array.from({ length: size }, (_, i) => (
                <motion.span key={i} className={marks ? `ink-drop is-${marks[i]}` : text[i] ? "ink-drop is-typed" : "ink-drop"} initial={false} animate={marks && !calm ? { scale: [0.7, 1.08, 1], rotate: [0, -6, 0] } : undefined} transition={{ delay: marks ? i * 0.09 : 0, duration: 0.3 }}>
                  {text[i] ?? ""}
                  {marks ? <span className="sr-only">{marks[i] === "here" ? " right place 位置对" : marks[i] === "else" ? " other place 位置不对" : " not in the word 没有"}</span> : null}
                </motion.span>
              ))}
            </motion.li>
          );
        })}
      </ol>
      <p className="family-note" role="status" id="ink-note">
        {over ? (
          <span className="ink-answer">
            <b lang={lang === "en" ? "en-US" : "zh-CN"}>{target.word.text}</b> {target.word.py ? <span lang="zh-Latn">{target.word.py}</span> : null} <small>{target.word.meaning}</small>
          </span>
        ) : note ? (
          <Both en={note.en} zh={note.zh} />
        ) : tries.length === 1 || tries.length === 2 ? (
          <span className="ink-legend">
            <i className="is-here" /> <One en="right place" zh="位置对了" /> <i className="is-else" /> <One en="another place" zh="换个位置" />
          </span>
        ) : null}
      </p>
      <div className="ink-keys" aria-label="Keyboard. 键盘">
        {KEYS.map((row, i) => (
          <div key={row}>
            {i === 2 ? (
              <button type="button" className="ink-key is-wide" id="ink-enter" onClick={() => type("enter")} disabled={over !== null}>
                <One en="Enter" zh="确定" />
              </button>
            ) : null}
            {Array.from(row, (key) => (
              <button key={key} type="button" className={keys[key] ? `ink-key is-${keys[key]}` : "ink-key"} data-key={key} onClick={() => type(key)} disabled={over !== null}>
                {key}
              </button>
            ))}
            {i === 2 ? (
              <button type="button" className="ink-key is-wide" id="ink-back" aria-label="Delete. 删除" onClick={() => type("back")} disabled={over !== null}>
                <svg viewBox="0 0 28 20" width="26" height="19" aria-hidden="true">
                  <path d="M9 2 H25 V18 H9 L2 10 Z M13.5 7 L19.5 13 M19.5 7 L13.5 13" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            ) : null}
          </div>
        ))}
      </div>
    </section>
  );
}
