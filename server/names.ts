/** Names people see. Letters of any script, digits, spaces, _ and -. No dots, so no web addresses. */
export const NAME_MIN = 2;
export const NAME_MAX = 20;

export function tidyName(raw: string): string {
  return raw.normalize("NFKC").replace(/\s+/g, " ").trim();
}

/** Two names that look the same are the same name. */
export function nameKey(name: string): string {
  return tidyName(name).toLowerCase().replace(/[\s._-]+/g, "");
}

/** Names that pretend to be Echo, and words that do not belong in a learning app. */
const RESERVED = /^(?:echo|admin|administrator|moderator|support|official|staff|system|root|google|wechat)\d*$|kemao|课猫|客服|管理员|官方|系统/;
const RUDE = [
  "fuck", "shit", "bitch", "cunt", "nigg", "faggot", "whore", "slut", "rape", "porn", "nazi", "hitler", "penis", "vagina", "dickhead", "asshole",
  "傻逼", "傻b", "妈的", "操你", "草泥马", "他妈", "婊", "妓", "鸡巴", "强奸", "色情", "约炮", "裸聊", "赌博", "代开发票",
];

export type NameProblem = "name-short" | "name-long" | "name-letters" | "name-not-allowed";

export function nameProblem(raw: string): NameProblem | null {
  const name = tidyName(raw);
  const size = Array.from(name).length;
  if (size < NAME_MIN) return "name-short";
  if (size > NAME_MAX) return "name-long";
  if (!/^[\p{L}\p{N}][\p{L}\p{M}\p{N} _-]*$/u.test(name)) return "name-letters";
  const key = nameKey(name);
  if (key.length < NAME_MIN) return "name-short";
  if (RESERVED.test(key) || [key, soundsLike(key)].some((word) => RESERVED.test(word) || RUDE.some((bad) => word.replace(FINE, "").includes(bad)))) return "name-not-allowed";
  return null;
}

/** Ordinary words with a rude one inside. */
const FINE = /grapes?|drapes?|scrapes?r?|therapist|trapeze|parapet|scunthorpe|shiitake/g;

/** Digits standing in for letters: "4dm1n". */
function soundsLike(key: string): string {
  return key.replace(/0/g, "o").replace(/1/g, "i").replace(/3/g, "e").replace(/4/g, "a").replace(/5/g, "s");
}
