import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useMemo, useState } from "react";
import { COURSE_PREVIEW_LINES, coursesFor, scenesFor } from "../coach/content";
import { readMemory } from "../coach/memory";
import { courseRun, sceneRun, warmupRun, type Run } from "../coach/plan";
import { useCoach } from "../coach/store";
import { SceneArt } from "../motion/SceneArt";
import type { Lang } from "../practice/types";
import { todayKey } from "../puzzles/store";
import { CatFigure } from "./CatFigure";
import { CoachRun } from "./play/CoachRun";

type Props = {
  lang: Lang;
  /** Practice pack the learner is on. New warm-up lines come from it first. */
  set: string;
  plus: boolean;
  onPlus: () => void;
};

export function CoachPanel({ lang, set, plus, onPlus }: Props) {
  const calm = Boolean(useReducedMotion());
  const coach = useCoach();
  const today = todayKey();
  const [run, setRun] = useState<Run | null>(null);
  // Read again after each run, because a run changes what is due.
  const plan = useMemo(() => warmupRun(lang, readMemory(), today, set), [lang, set, today, run]);
  const again = plan.steps.filter((step) => step.why === "again").length;
  const fresh = plan.steps.length - again;
  const warmed = coach.warmups.includes(today);
  const pop = (i: number) => (calm ? {} : { initial: { opacity: 0, y: 18 }, animate: { opacity: 1, y: 0 }, transition: { type: "spring" as const, stiffness: 300, damping: 28, delay: i * 0.05 } });

  const planEn = again > 0 && fresh > 0 ? `${again} to bring back, ${fresh} new.` : again > 0 ? `${again} to bring back.` : `${fresh} new lines.`;
  const planZh = again > 0 && fresh > 0 ? `${again} 句复习，${fresh} 句新的。` : again > 0 ? `${again} 句复习。` : `${fresh} 句新的。`;

  return (
    <div className="play" id="coach-panel">
      <motion.section className="coach-card" aria-label="Coach. 教练" {...pop(0)}>
        <div className="coach-cat">
          <CatFigure mood={warmed ? "happy" : "idle"} season="scholar" variant="peek" />
        </div>
        <div className="coach-say">
          <p className="bubble">
            {warmed ? "Warm-up done. Try a role-play next!" : `Today: five lines with me. ${planEn}`}
            <small>{warmed ? "热身完成！再来一段情景对话吧。" : `今天跟我练五句。${planZh}`}</small>
          </p>
          <button type="button" className={warmed ? "act ghost" : "act primary"} id="open-warmup" onClick={() => setRun(plan)}>
            <b>{warmed ? "Warm up again" : "Start warm-up"}</b>
            <small>{warmed ? "再热身一次" : "开始热身"}</small>
          </button>
        </div>
      </motion.section>

      <motion.section className="shelf" aria-label="Role-plays. 情景对话" {...pop(1)}>
        <h2>
          Role-plays <small>情景对话</small>
        </h2>
        <ul className="scene-grid" id="scene-grid">
          {scenesFor(lang).map((scene) => {
            const locked = scene.plus && !plus;
            const mine = scene.turns.filter((turn) => turn.who === "you").length;
            const best = coach.done[`scene:${scene.id}`];
            return (
              <li key={scene.id}>
                <button type="button" className={locked ? "scene-card is-locked" : "scene-card"} data-scene={scene.id} onClick={() => (locked ? onPlus() : setRun(sceneRun(scene)))}>
                  <SceneArt art={scene.art} still />
                  <span className="scene-copy">
                    <b>{scene.title}</b>
                    <small>{scene.zhTitle}</small>
                  </span>
                  {locked ? <PlusTag /> : best !== undefined ? <span className={best >= mine ? "done-tag is-full" : "done-tag"}>{best}/{mine}</span> : null}
                </button>
              </li>
            );
          })}
        </ul>
      </motion.section>

      <motion.section className="shelf" aria-label="Study courses. 学习课程" {...pop(2)}>
        <h2>
          Study courses <small>学习课程</small>
        </h2>
        <ul className="course-list" id="course-list">
          {coursesFor(lang).map((course) => {
            const best = coach.done[`course:${course.id}`] ?? 0;
            return (
              <li key={course.id}>
                <button type="button" className="course-card" data-course={course.id} onClick={() => setRun(courseRun(course, plus))}>
                  <SceneArt art={course.art} still crop />
                  <span className="course-copy">
                    <b>{course.title}</b>
                    <small>{course.zhTitle}</small>
                    <span>
                      {course.about} <small>{course.zhAbout}</small>
                    </span>
                    <span className="course-bar" aria-hidden="true">
                      <i style={{ width: `${(best / course.lines.length) * 100}%` }} />
                    </span>
                    <span className="course-count">
                      {best}/{course.lines.length} clear 已说对
                      {plus ? "" : ` · first ${COURSE_PREVIEW_LINES} free 前 ${COURSE_PREVIEW_LINES} 句免费`}
                    </span>
                  </span>
                  {plus ? null : <PlusTag />}
                </button>
              </li>
            );
          })}
        </ul>
      </motion.section>

      {plus ? null : (
        <motion.button type="button" className="plus-banner" id="coach-plus" onClick={onPlus} {...pop(3)}>
          <span className="plus-seal" aria-hidden="true">
            全
          </span>
          <span>
            <b>Echo Plus</b>
            <small>All role-plays, all courses, no puzzle limits. 全部情景、全部课程、不限题数。</small>
          </span>
        </motion.button>
      )}

      <AnimatePresence>{run ? <CoachRun key={run.id} run={run} plus={plus} onClose={() => setRun(null)} onPlus={onPlus} /> : null}</AnimatePresence>
    </div>
  );
}

export function PlusTag() {
  return (
    <span className="plus-tag">
      <svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true">
        <path d="M7 11 V8 a5 5 0 0 1 10 0 v3 M5 11 h14 v10 H5 Z" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinejoin="round" />
      </svg>
      Plus
    </span>
  );
}
