import { motion, useReducedMotion } from "framer-motion";
import { useMemo } from "react";
import { COURSE_PREVIEW_LINES, coursesFor, scenesFor } from "../coach/content";
import { readMemory } from "../coach/memory";
import { courseRun, sceneRun, warmupRun } from "../coach/plan";
import { useCoach } from "../coach/store";
import { SceneArt } from "../motion/SceneArt";
import type { Lang } from "../practice/types";
import { todayKey } from "../puzzles/store";
import { useGo } from "../ui/go";
import { CatFigure } from "./CatFigure";
import { Gem } from "./Icons";
import { Both, One, Two } from "../ui/first";

type Props = {
  lang: Lang;
  /** Practice pack the learner is on. New warm-up lines come from it first. */
  set: string;
  plus: boolean;
};

export function CoachPanel({ lang, set, plus }: Props) {
  const go = useGo();
  const calm = Boolean(useReducedMotion());
  const coach = useCoach();
  const today = todayKey();
  // Read again after each run, because a run changes what is due.
  const plan = useMemo(() => warmupRun(lang, readMemory(), today, set), [lang, set, today, coach]);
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
            <Both en={warmed ? "Warm-up done. Try a role-play next!" : `Today: five lines with me. ${planEn}`} zh={warmed ? "热身完成！再来一段情景对话吧。" : `今天跟我练五句。${planZh}`} />
          </p>
          <button type="button" className={warmed ? "act ghost" : "act primary"} id="open-warmup" onClick={() => go.run(plan)}>
            <Two en={warmed ? "Warm up again" : "Start warm-up"} zh={warmed ? "再热身一次" : "开始热身"} />
          </button>
        </div>
      </motion.section>

      <motion.section className="shelf" aria-label="Role-plays. 情景对话" {...pop(1)}>
        <h2>
          <Both en="Role-plays" zh="情景对话" />
        </h2>
        <ul className="scene-grid" id="scene-grid">
          {scenesFor(lang).map((scene) => {
            const locked = scene.plus && !plus;
            const mine = scene.turns.filter((turn) => turn.who === "you").length;
            const best = coach.done[`scene:${scene.id}`];
            return (
              <li key={scene.id}>
                <button type="button" className={locked ? "scene-card is-locked" : "scene-card"} data-scene={scene.id} onClick={() => (locked ? go.plus() : go.run(sceneRun(scene)))}>
                  <SceneArt art={scene.art} still />
                  <span className="scene-copy">
                    <Two en={scene.title} zh={scene.zhTitle} />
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
          <Both en="Study courses" zh="学习课程" />
        </h2>
        <ul className="course-list" id="course-list">
          {coursesFor(lang).map((course) => {
            const best = coach.done[`course:${course.id}`] ?? 0;
            return (
              <li key={course.id}>
                <button type="button" className="course-card" data-course={course.id} onClick={() => go.run(courseRun(course, plus))}>
                  <SceneArt art={course.art} still crop />
                  <span className="course-copy">
                    <Two en={course.title} zh={course.zhTitle} />
                    <span>
                      <Both en={course.about} zh={course.zhAbout} />
                    </span>
                    <span className="course-bar" aria-hidden="true">
                      <i style={{ width: `${(best / course.lines.length) * 100}%` }} />
                    </span>
                    <span className="course-count">
                      <One en={`${best}/${course.lines.length} clear${plus ? "" : ` · first ${COURSE_PREVIEW_LINES} free`}`} zh={`已说对 ${best}/${course.lines.length}${plus ? "" : ` · 前 ${COURSE_PREVIEW_LINES} 句免费`}`} />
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
        <motion.button type="button" className="plus-banner" id="coach-plus" onClick={go.plus} {...pop(3)}>
          <Gem size={44} />
          <span>
            <b>Echo Plus</b>
            <small>
              <One en="Every role-play and course, and no limits on games." zh="全部情景和课程，游戏不限次数。" />
            </small>
          </span>
        </motion.button>
      )}
    </div>
  );
}

export function PlusTag() {
  return (
    <span className="plus-tag">
      <Gem size={14} />
      Plus
    </span>
  );
}
