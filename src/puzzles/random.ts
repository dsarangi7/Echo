/** Small seeded random, so a daily puzzle is the same for everyone on that day. */

export type Rng = () => number;

/** FNV-1a over UTF-8. Also names the coach clips (scripts/generate-coach-audio.py). */
export function hashText(text: string): number {
  let value = 0x811c9dc5;
  for (const byte of new TextEncoder().encode(text)) {
    value = Math.imul(value ^ byte, 0x01000193) >>> 0;
  }
  return value;
}

/** mulberry32 */
export function seeded(seed: string | number): Rng {
  let a = (typeof seed === "number" ? seed : hashText(seed)) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function pick<T>(rng: Rng, list: readonly T[]): T {
  return list[Math.min(list.length - 1, Math.floor(rng() * list.length))]!;
}

export function shuffle<T>(rng: Rng, list: readonly T[]): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

/** `count` different items, in random order. */
export function sample<T>(rng: Rng, list: readonly T[], count: number): T[] {
  return shuffle(rng, list).slice(0, count);
}
