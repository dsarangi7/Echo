import { gameInfo, type GameId, type GameResult } from "../games/types";
import { INK_TRIES } from "../games/ink";
import { FAMILIES_BEST } from "../games/families";
import { LESSON_LINES } from "../games/lesson";
import type { Lang } from "../practice/types";
import { challengeLink, encodeChallenge, type ChallengeCode } from "./code";

/** What a score means, in words. */
export function scoreText(game: GameId, result: GameResult): { en: string; zh: string } {
  const n = result.points;
  if (game === "pairs") return { en: `${n} ${n === 1 ? "pair" : "pairs"}`, zh: `配对 ${n} 组` };
  if (game === "families") return { en: `${n} of ${FAMILIES_BEST}`, zh: `${n} 分（满分 ${FAMILIES_BEST}）` };
  if (game === "ink") return n === 0 ? { en: "not found", zh: "没猜出来" } : { en: `found in ${INK_TRIES + 1 - n}`, zh: `${INK_TRIES + 1 - n} 次猜中` };
  return { en: `${n} of ${LESSON_LINES * 2}`, zh: `${n} 分（满分 ${LESSON_LINES * 2}）` };
}

/** The message to paste into a chat. The score stays inside the code, so it is a surprise. */
export function challengeMessage(code: ChallengeCode, first: Lang): string {
  const game = gameInfo(code.game);
  const text = encodeChallenge(code);
  const link = challengeLink(text);
  if (code.kind === "reply") {
    return first === "zh" ? `我应战了！课猫 Echo ·「${game.zh}」。看看谁赢了：打开链接，或者把整段话粘贴到课猫里。\n${link}` : `I took your challenge! 课猫 Echo · ${game.en}. See who won: open the link, or paste this whole message into Echo.\n${link}`;
  }
  return first === "zh" ? `来挑战我！课猫 Echo ·「${game.zh}」。同一局，看谁更厉害：打开链接，或者把整段话粘贴到课猫里。\n${link}` : `Beat me if you can! 课猫 Echo · ${game.en}. We both get the same game: open the link, or paste this whole message into Echo.\n${link}`;
}

export async function shareText(text: string): Promise<"shared" | "copied" | "failed"> {
  const nav = navigator as Navigator & { share?: (data: { text: string }) => Promise<void> };
  if (nav.share && /Android|iPhone|iPad/i.test(navigator.userAgent)) {
    try {
      await nav.share({ text });
      return "shared";
    } catch (err) {
      if ((err as Error).name === "AbortError") return "failed";
    }
  }
  return (await copyText(text)) ? "copied" : "failed";
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // WebViews and in-app browsers without the clipboard API.
    const box = document.createElement("textarea");
    box.value = text;
    box.style.cssText = "position:fixed;opacity:0";
    document.body.append(box);
    box.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch {
      /* Nothing else to try. The text is on screen to copy by hand. */
    }
    box.remove();
    return ok;
  }
}
