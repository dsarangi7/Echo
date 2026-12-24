import { readPrefs } from "../ui/prefs";

let player: HTMLAudioElement | null = null;

/** Say one word of a game. Quiet when Settings → Sounds is off. */
export function sayWord(clip: string): void {
  if (!readPrefs().feedback || typeof Audio === "undefined") return;
  try {
    player ??= new Audio();
    player.src = clip;
    void player.play().catch(() => undefined);
  } catch {
    /* A word without sound is still a word. */
  }
}

export function hushWord(): void {
  player?.pause();
}
