/** Faces to choose from. Drawn in src/components/Critter.tsx. */
export const AVATARS = [
  { id: "cat", en: "Cat", zh: "猫" },
  { id: "panda", en: "Panda", zh: "熊猫" },
  { id: "rabbit", en: "Rabbit", zh: "兔子" },
  { id: "fox", en: "Fox", zh: "狐狸" },
  { id: "tiger", en: "Tiger", zh: "老虎" },
  { id: "duck", en: "Duck", zh: "鸭子" },
  { id: "monkey", en: "Monkey", zh: "猴子" },
  { id: "bear", en: "Bear", zh: "熊" },
  { id: "pig", en: "Pig", zh: "猪" },
  { id: "dragon", en: "Dragon", zh: "龙" },
] as const;

export type AvatarId = (typeof AVATARS)[number]["id"];

export function isAvatar(value: unknown): value is AvatarId {
  return AVATARS.some((avatar) => avatar.id === value);
}
