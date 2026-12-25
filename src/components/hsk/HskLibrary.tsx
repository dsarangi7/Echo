import { useState } from "react";
import { useVoiceTurn } from "../../coach/useVoiceTurn";
import { patternSpeech } from "../../hsk/clips";
import { curriculum, wordOf } from "../../hsk/curriculum";
import { remake } from "../../hsk/items";
import { exampleOf } from "../../hsk/recall";
import { REPAIR_DAYS, dominantTag } from "../../hsk/session";
import { EMPTY_HSK, updateHsk, useHsk } from "../../hsk/store";
import { TAGS } from "../../hsk/types";
import { addShanghaiDays } from "../../practice/shanghai";
import { todayKey } from "../../puzzles/store";
import { Stage } from "../play/Stage";
import { Pinyin, TAG_NAME, TagChip, WordLine, hearHsk } from "./bits";
import { PatternExample } from "./HskSession";
import { Two, Both } from "../../ui/first";
import { AnswerLines } from "./QuizCard";

export type LibraryPage = "words" | "patterns" | "mistakes";

export function HskLibrary({ page, onClose }: { page: LibraryPage; onClose: () => void }) {
  if (page === "words") return <Words onClose={onClose} />;
  if (page === "patterns") return <Patterns onClose={onClose} />;
  return <Mistakes onClose={onClose} />;
}

const Ear = () => (
  <svg viewBox="0 0 48 48" width="22" height="22" aria-hidden="true">
    <path d="M9 18 H17 L28 9 V39 L17 30 H9 Z" fill="currentColor" />
    <path d="M33 17 q5 7 0 14 M37.5 12 q9 12 0 24" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" />
  </svg>
);

const STATUS = { new: { en: "New", zh: "新" }, learning: { en: "Learning", zh: "在学" }, known: { en: "Known", zh: "会了" }, "R-only": { en: "Recognise", zh: "听懂就行" } } as const;

function Words({ onClose }: { onClose: () => void }) {
  const { words } = useHsk();
  const voice = useVoiceTurn();
  const [open, setOpen] = useState<number | null>(null);
  return (
    <Stage id="hsk-library" label="Word bands. 单词" onClose={onClose} top={<p className="play-name"><Two en="26 word bands" zh="单词" gap /></p>}>
      <div className="hsk-bands" id="hsk-words">
        {curriculum.bands.map((band, i) => {
          const met = band.wordIds.filter((id) => words[id]).length;
          return (
            <details key={band.id}>
              <summary>
                <b>
                  {i + 1}. {band.label}
                </b>
                <span className={met === band.wordIds.length ? "done-tag is-full" : "done-tag"}>
                  {met}/{band.wordIds.length}
                </span>
              </summary>
              <ul>
                {band.wordIds.map((id) => {
                  const word = wordOf(id);
                  const mine = words[id];
                  const status = word.status === "R-only" ? "R-only" : mine?.status;
                  return (
                    <li key={id}>
                      <button type="button" className="hsk-row" aria-expanded={open === id} onClick={() => setOpen(open === id ? null : id)}>
                        <b lang="zh-CN">{word.hanzi}</b>
                        <Pinyin text={word.pinyin} />
                        <span>{word.meaning}</span>
                      </button>
                      <button type="button" className="hsk-ear" aria-label={`Hear ${word.hanzi}. 听一听`} onClick={() => hearHsk(voice, word.hanzi)}>
                        <Ear />
                      </button>
                      {open === id ? (
                        <div className="hsk-more">
                          <WordLine line={exampleOf(id)} py />
                          <p className="verdict-mean">{exampleOf(id).en}</p>
                          {word.note ? <p className="hsk-note">{word.note}</p> : null}
                          <p className="hsk-note">
                            {status ? `${STATUS[status].en} ${STATUS[status].zh}` : "Not taught yet 还没学"}
                            {mine && word.status !== "R-only" ? ` · next review ${mine.due}` : ""}
                          </p>
                        </div>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            </details>
          );
        })}
        {voice.note ? <p className="play-note" role="status">{voice.note}</p> : null}
      </div>
    </Stage>
  );
}

function Patterns({ onClose }: { onClose: () => void }) {
  const voice = useVoiceTurn();
  return (
    <Stage id="hsk-library" label="Sentence patterns. 句型" onClose={onClose} top={<p className="play-name"><Two en="52 patterns" zh="句型" gap /></p>}>
      <ul className="hsk-patterns" id="hsk-patterns">
        {curriculum.patterns.map((pattern) => (
          <li key={pattern.id}>
            <p className="hsk-formula">{pattern.formula}</p>
            <button type="button" className="hsk-ear" aria-label={`Hear ${pattern.exampleHanzi} 听一听`} onClick={() => hearHsk(voice, patternSpeech(pattern).zh)}>
              <Ear />
            </button>
            <PatternExample pattern={pattern} />
            <p className="hsk-note">{pattern.teachingPoint}</p>
          </li>
        ))}
      </ul>
      {voice.note ? <p className="play-note" role="status">{voice.note}</p> : null}
    </Stage>
  );
}

function Mistakes({ onClose }: { onClose: () => void }) {
  const { log } = useHsk();
  const [sure, setSure] = useState(false);
  const today = todayKey();
  const since = addShanghaiDays(today, -REPAIR_DAYS);
  const recent = log.filter((miss) => miss.day > since);
  const count = (tag: string) => recent.filter((miss) => miss.tag === tag).length;
  const most = Math.max(1, ...TAGS.map(count));
  const top = dominantTag(log, today);
  const items = [...new Set(log.filter((miss) => miss.from !== "recall").map((miss) => miss.item).reverse())].slice(0, 20).flatMap((id) => remake(id) ?? []);
  return (
    <Stage id="hsk-library" label="Mistakes. 错题" onClose={onClose} top={<p className="play-name"><Two en="Mistakes" zh="错题" gap /></p>}>
      <section className="end-card" id="hsk-mistakes">
        <h2>
          <Both en={recent.length === 0 ? "No mistakes yet" : `${recent.length} in the last ${REPAIR_DAYS} days`} zh={recent.length === 0 ? "还没有错题" : `最近 ${REPAIR_DAYS} 天错了 ${recent.length} 题`} />
        </h2>
        {recent.length > 0 ? (
          <ul className="tag-bars">
            {TAGS.map((tag) => (
              <li key={tag} className={tag === top ? "is-top" : undefined}>
                <TagChip tag={tag} />
                <span className="course-bar is-miss" aria-hidden="true">
                  <i style={{ width: `${(count(tag) / most) * 100}%` }} />
                </span>
                <b>{count(tag)}</b>
              </li>
            ))}
          </ul>
        ) : null}
        <p>
          {top ? `Your next lesson has a repair drill for ${top}: ${TAG_NAME[top].en}.` : "Two mistakes of one kind start a repair drill in the next lesson."}{" "}
         <Both en="" zh={top ? `下次课会加练 ${top}：${TAG_NAME[top].zh}。` : "同一类错两次，下次课就会加练。"} />
        </p>
      </section>
      {items.length > 0 ? (
        <section className="shelf mock-wrong">
          {items.map((item) => (
            <details key={item.id}>
              <summary>
                <TagChip tag={item.tag} /> <span lang="zh-CN">{item.line.zh.replace("_", "＿＿")}</span>
              </summary>
              <AnswerLines item={item} />
              <p className="verdict-tip">{item.explanation}</p>
            </details>
          ))}
        </section>
      ) : null}
      <button
        type="button"
        className="quiet-link"
        id="hsk-reset"
        onClick={() => {
          if (!sure) return setSure(true);
          updateHsk(() => EMPTY_HSK);
          onClose();
        }}
      >
        <Both en={sure ? "Tap again to erase all HSK 1 progress" : "Start HSK 1 over"} zh={sure ? "再点一次，清空 HSK 1 的全部进度" : "重新开始 HSK 1"} />
      </button>
    </Stage>
  );
}

