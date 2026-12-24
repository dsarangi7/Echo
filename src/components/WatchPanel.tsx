import { motion, useReducedMotion } from "framer-motion";
import { scenesFor, type Scene } from "../coach/content";
import { actorFor, episodeSeconds } from "../coach/watch";
import { useProfile } from "../friends/account";
import { SceneArt } from "../motion/SceneArt";
import type { Lang } from "../practice/types";
import { seeded } from "../puzzles/random";
import { todayKey } from "../puzzles/store";
import { Both, One, Two } from "../ui/first";
import { useGo } from "../ui/go";
import { persisted } from "../ui/persist";
import { Face } from "./Critter";

export const seenStore = persisted<string[]>("echo-watched", (raw) => (Array.isArray(raw) ? raw.filter((v): v is string => typeof v === "string").slice(-80) : []));

/** Short animated shows, made from the role-plays. Every one is free to watch. */
export function WatchPanel({ lang }: { lang: Lang }) {
  const go = useGo();
  const calm = Boolean(useReducedMotion());
  const seen = seenStore.use();
  const scenes = scenesFor(lang);
  const waiting = scenes.filter((scene) => !seen.includes(scene.id));
  const pool = waiting.length > 0 ? waiting : scenes;
  const top = waiting.length === scenes.length ? scenes[0]! : pool[Math.floor(seeded(`watch:${lang}:${todayKey()}`)() * pool.length)]!;
  const pop = (i: number) => (calm ? {} : { initial: { opacity: 0, y: 18 }, animate: { opacity: 1, y: 0 }, transition: { type: "spring" as const, stiffness: 300, damping: 28, delay: i * 0.05 } });
  return (
    <div className="watch" id="watch-panel">
      <motion.button type="button" className="feature-card" id="watch-feature" onClick={() => go.watch(top)} {...pop(0)}>
        <SceneArt art={top.art} />
        <span className="feature-play" aria-hidden="true">
          <PlayMark />
        </span>
        <span className="feature-copy">
          <em>
            <One en="Tonight's show" zh="今晚好戏" />
          </em>
          <Two en={top.title} zh={top.zhTitle} />
        </span>
      </motion.button>
      <motion.section className="shelf" aria-label="All shows. 全部剧目" {...pop(1)}>
        <h2>
          <Both en="All shows" zh="全部剧目" />
        </h2>
        <ul className="show-list" id="show-list">
          {scenes.map((scene) => (
            <ShowRow key={scene.id} scene={scene} seen={seen.includes(scene.id)} onWatch={() => go.watch(scene)} />
          ))}
        </ul>
      </motion.section>
    </div>
  );
}

function ShowRow({ scene, seen, onWatch }: { scene: Scene; seen: boolean; onWatch: () => void }) {
  const mine = useProfile().avatar;
  const seconds = episodeSeconds(scene);
  return (
    <li>
      <button type="button" className="show-card" data-show={scene.id} onClick={onWatch}>
        <span className="show-art">
          <SceneArt art={scene.art} still />
          <i>{`0:${String(seconds).padStart(2, "0")}`}</i>
        </span>
        <span className="show-copy">
          <Two en={scene.title} zh={scene.zhTitle} />
          <span className="show-cast">
            <Face kind={actorFor(scene, mine)} size={26} />
            <Face kind={mine} size={26} />
            {seen ? (
              <em>
                <One en="Watched" zh="看过了" />
              </em>
            ) : null}
          </span>
        </span>
      </button>
    </li>
  );
}

export function PlayMark() {
  return (
    <svg viewBox="0 0 24 24" width="30" height="30">
      <path d="M8 5.5 L18.5 12 L8 18.5 Z" fill="currentColor" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
    </svg>
  );
}
