import { useState } from "react";
import { profileStore, sendDuel, useCommunity, useProfile } from "../../friends/account";
import { explain } from "../../friends/api";
import { cleanName, NAME_MAX } from "../../friends/code";
import { saveDuel, type Duel } from "../../friends/duels";
import { challengeMessage, shareText } from "../../friends/share";
import { freshSeed } from "../../games/store";
import type { GameId, GameResult } from "../../games/types";
import type { Lang } from "../../practice/types";
import { todayKey } from "../../puzzles/store";
import { Both, Two, useFirst } from "../../ui/first";
import { Face } from "../Critter";

type Props = {
  /** The challenge being answered, or null to start one. */
  duel: Duel | null;
  game: GameId;
  lang: Lang;
  seed: string;
  result: GameResult;
  onSent: (duel: Duel) => void;
};

/** Send a challenge: to a friend with an account, or as a message for any chat app. */
export function ShareBox({ duel, game, lang, seed, result, onSent }: Props) {
  const first = useFirst();
  const profile = useProfile();
  const community = useCommunity();
  const [name, setName] = useState(profile.name);
  const [state, setState] = useState<"idle" | "shared" | "copied" | "failed">("idle");
  const [told, setTold] = useState<Record<string, { en: string; zh: string }>>({});
  const [mine, setMine] = useState<Duel | null>(duel);
  const reply = duel?.from === "them";
  const clean = cleanName(name);

  const code = (row: Duel) => ({ id: row.id, kind: reply ? ("reply" as const) : ("ask" as const), game, lang, seed, name: clean, avatar: profile.avatar, result });
  const share = async () => {
    if (!clean) return;
    profileStore.edit((p) => ({ ...p, name: clean }));
    const row = mine ?? saveDuel({ id: freshSeed() + freshSeed().slice(0, 3), via: "code", game, lang, seed, from: "me", them: null, mine: result, theirs: null, day: todayKey(), counted: false });
    if (!mine) {
      setMine(row);
      onSent(row);
    }
    setState(await shareText(challengeMessage(code(row), first)));
  };

  return (
    <div className="share-box" id="share-box">
      {!reply && community.data && community.data.friends.length > 0 ? (
        <ul className="share-friends">
          {community.data.friends.map((friend) => (
            <li key={friend.id}>
              <button
                type="button"
                disabled={told[friend.id] !== undefined}
                onClick={() =>
                  void sendDuel(friend.id, game, lang, seed, result).then((err) => setTold((now) => ({ ...now, [friend.id]: err ? explain(err) : { en: "Sent", zh: "已发送" } })))
                }
              >
                <Face kind={friend.avatar} size={44} />
                <b>{friend.name}</b>
                <small>{told[friend.id] ? <Both en={told[friend.id]!.en} zh={told[friend.id]!.zh} /> : <Both en="Send" zh="发送" />}</small>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      <label className="field">
        <span>
          <Both en="Your name, for your friend to see" zh="你的名字，给朋友看" />
        </span>
        <input id="share-name" value={name} maxLength={NAME_MAX} autoComplete="nickname" onChange={(event) => setName(event.target.value)} readOnly={community.signedIn} />
      </label>
      <button type="button" className="act primary" id="share-send" disabled={!clean} onClick={() => void share()}>
        {state === "copied" ? <Two en="Copied. Paste it in a chat." zh="已复制，去微信里粘贴吧" /> : state === "shared" ? <Two en="Sent" zh="已发送" /> : <Two en={reply ? "Send my answer" : "Send in WeChat or any chat"} zh={reply ? "把应战结果发给对方" : "发到微信或其他聊天"} />}
      </button>
      {state === "failed" && mine ? (
        <textarea className="share-text" id="share-text" readOnly value={challengeMessage(code(mine), first)} onFocus={(event) => event.target.select()} rows={4} />
      ) : null}
      <p className="left-note">
        <Both en="Your friend gets the same game. No account needed." zh="朋友玩的是同一局，不用注册。" />
      </p>
    </div>
  );
}
