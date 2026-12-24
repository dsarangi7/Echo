import type { AvatarId } from "../friends/avatars";
import type { Scene } from "./content";

/** Who plays the other person. The learner's part is played by their own profile face. */
const CAST: Record<string, AvatarId> = {
  "zh-friend": "rabbit",
  "zh-family": "bear",
  "zh-rider": "monkey",
  "zh-taxi": "tiger",
  "zh-tea": "panda",
  "zh-hospital": "duck",
  "zh-rent": "fox",
  "zh-bank": "pig",
  "zh-train": "dragon",
  "zh-parcel": "monkey",
  "en-cafe": "fox",
  "en-airport": "bear",
  "en-morning": "duck",
  "en-late": "tiger",
  "en-quality": "bear",
  "en-interview": "dragon",
  "en-hotel": "rabbit",
  "en-client": "fox",
  "en-present": "tiger",
  "en-price": "pig",
};

export function actorFor(scene: Pick<Scene, "id">, mine: AvatarId): AvatarId {
  const actor = CAST[scene.id] ?? "panda";
  // Two of the same face would be hard to follow.
  return actor === mine ? (mine === "panda" ? "rabbit" : "panda") : actor;
}

/** About how long an episode runs. */
export function episodeSeconds(scene: Scene): number {
  const size = scene.turns.reduce((n, turn) => n + (scene.lang === "en" ? turn.en.length * 0.075 : turn.zh.length * 0.26) + 1.4, 0);
  return Math.max(15, Math.round(size / 5) * 5);
}
