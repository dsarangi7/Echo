import { motion } from "framer-motion";
import { useState, type ReactNode } from "react";
import type { VoiceTurn } from "../../coach/useVoiceTurn";
import { wordOf } from "../../hsk/curriculum";
import { builtRight, exampleOf, type RecallItem } from "../../hsk/recall";
import { Two, Both } from "../../ui/first";
import { HearButton, Pinyin, WordLine } from "./bits";

const ASK = {
  meaning: { en: "What does it mean?", zh: "是什么意思？" },
  reverse: { en: "Which one is it?", zh: "是哪一个？" },
  tone: { en: "How is it said?", zh: "怎么读？" },
  build: { en: "Put it into Chinese", zh: "用汉语说" },
} as const;

/** One recall question. `children` is the footer, once it is answered. */
export function RecallCard({ item, answer, onAnswer }: { item: RecallItem; answer: { right: boolean; chosen: number } | null; onAnswer: (right: boolean, chosen: number) => void }) {
  const word = wordOf(item.wordId);
  const [used, setUsed] = useState<number[]>([]);
  const ask = ASK[item.kind];
  const tiles = item.tiles ?? [];
  return (
    <motion.section className="hsk-item" data-recall={item.kind} data-word={item.wordId} initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ type: "spring", stiffness: 340, damping: 30 }}>
      <p className="puzzle-ask">
        <Both en={ask.en} zh={ask.zh} />
      </p>
      {item.kind === "meaning" || item.kind === "tone" ? <p className="hsk-big" lang="zh-CN">{word.hanzi}</p> : null}
      {item.kind === "reverse" ? <p className="hsk-prompt">{word.meaning}</p> : null}
      {item.kind === "build" ? <p className="hsk-prompt">{item.line!.en}</p> : null}

      {item.kind === "build" ? (
        <>
          <div className="tray" aria-label="Your sentence. 你的句子">
            {used.length === 0 ? <span className="play-note"><Both en="Tap the words in order. One does not belong." zh="按顺序点词，有一个是多余的。" /></span> : null}
            {used.map((tile, i) => (
              <button key={tile} type="button" className={`tile${answer ? (answer.right ? " ok" : " bad") : ""}`} disabled={answer !== null} onClick={() => setUsed((now) => now.filter((_, n) => n !== i))}>
                <b lang="zh-CN">{tiles[tile]}</b>
              </button>
            ))}
          </div>
          <div className="bank">
            {tiles.map((tile, i) =>
              used.includes(i) ? null : (
                <button key={i} type="button" className="tile" disabled={answer !== null} onClick={() => setUsed((now) => [...now, i])}>
                  <b lang="zh-CN">{tile}</b>
                </button>
              ),
            )}
          </div>
          {answer ? null : (
            <button type="button" className="act primary puzzle-check" id="recall-check" disabled={used.length < 2} onClick={() => onAnswer(builtRight(item.line!, used.map((i) => tiles[i]!)), -1)}>
              <Two en="Check" zh="核对" />
            </button>
          )}
        </>
      ) : (
        <div className="hsk-options" role="group" aria-label="Choose one. 选一个">
          {item.options.map((option, i) => (
            <button key={option} type="button" className={`choice${answer ? (i === item.answer ? " ok" : i === answer.chosen ? " bad" : " off") : ""}`} data-option={i} disabled={answer !== null} onClick={() => onAnswer(i === item.answer, i)}>
              <i aria-hidden="true">{"ABC"[i]}</i>
              {item.kind === "tone" ? <Pinyin text={option} /> : item.kind === "reverse" ? <span className="hsk-hz-option" lang="zh-CN">{option}</span> : <span>{option}</span>}
            </button>
          ))}
        </div>
      )}
    </motion.section>
  );
}

/** Characters, pinyin, English, example. The word card shown after every recall answer. */
export function WordFacts({ id, line }: { id: number; line?: RecallItem["line"] }) {
  const word = wordOf(id);
  const example = line ?? exampleOf(id);
  return (
    <>
      <p className="hsk-fact">
        <b lang="zh-CN">{word.hanzi}</b> <Pinyin text={word.pinyin} /> <span>{word.meaning}</span>
      </p>
      <WordLine line={example} py />
      <p className="verdict-mean">{example.en}</p>
    </>
  );
}

export function RecallVerdict({ item, right, voice, again, onNext }: { item: RecallItem; right: boolean; voice: VoiceTurn; again?: boolean; onNext: () => void }): ReactNode {
  return (
    <motion.div className={right ? "verdict is-right" : "verdict is-wrong"} id="verdict" role="status" initial={{ y: 90, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: "spring", stiffness: 420, damping: 34 }}>
      <p className="verdict-head">
        <Two en={right ? "Right" : "Look again"} zh={right ? "对了" : "再看一遍"} />
        {!right && again ? <span className="verdict-change is-small">Back in a moment, and tomorrow</span> : null}
      </p>
      <div className="verdict-line">
        <WordFacts id={item.wordId} line={item.line} />
        {wordOf(item.wordId).note ? <p className="verdict-tip">{wordOf(item.wordId).note}</p> : null}
      </div>
      <div className="play-acts">
        <HearButton voice={voice} zh={item.line?.zh ?? wordOf(item.wordId).hanzi} id="verdict-hear" />
        <button type="button" className="act primary" id="verdict-next" onClick={onNext}>
          <Two en="Next" zh="下一个" />
        </button>
      </div>
    </motion.div>
  );
}
