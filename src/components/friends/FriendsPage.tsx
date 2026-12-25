import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState, type ReactNode } from "react";
import { answerFriend, askFriend, block, declineDuel, deleteAccount, refreshCommunity, report, setFindable, signOut, unfriend, useCommunity, type Answer } from "../../friends/account";
import { explain, type Person, type ServerDuel } from "../../friends/api";
import { decodeChallenge } from "../../friends/code";
import { outcome, takeCode, useDuels, type Duel } from "../../friends/duels";
import { GAMES, gameInfo, type GameId } from "../../games/types";
import type { Lang } from "../../practice/types";
import { todayKey } from "../../puzzles/store";
import { Both, One, Two } from "../../ui/first";
import { useGo, type GameStart } from "../../ui/go";
import { Face } from "../Critter";
import { openMatch } from "../games/GamePlay";
import { Head } from "../home/HomePanel";
import { Sheet } from "../home/PlaySheet";
import { GameArt } from "../Icons";
import { Stage } from "../play/Stage";
import { AccountForms } from "./AccountForms";

type Say = { en: string; zh: string };
export type FriendsView = "list" | "join" | "code";

/** Friends and challenges. Works with codes alone, and does more with an account. */
export function FriendsPage({ lang, view, code, onClose }: { lang: Lang; view: FriendsView; code: string; onClose: () => void }) {
  const go = useGo();
  const community = useCommunity();
  const duels = useDuels();
  const [joining, setJoining] = useState(view === "join" && !community.signedIn);
  const [note, setNote] = useState<Say | null>(null);
  const [pick, setPick] = useState<{ to: { id: string; name: string } | null } | null>(null);
  const [menu, setMenu] = useState<Person | null>(null);
  const data = community.data;

  useEffect(() => {
    void refreshCommunity(true);
  }, []);

  const tell = (promise: Promise<Answer>, good: Say) =>
    void promise.then((err) => {
      setNote(err ? explain(err) : good);
    });
  const start = (to: { id: string; name: string } | null, game: GameId) => {
    setPick(null);
    if (to) go.game({ game, to });
    else void openMatch(game, lang).then((found: GameStart) => go.game(found));
  };

  const waiting = data?.duels.filter((duel) => duel.from === "them" && !duel.mine) ?? [];
  const sent = data?.duels.filter((duel) => duel.from === "me" && !duel.theirs) ?? [];
  const open = duels.filter((duel) => duel.via === "code" && duel.from === "them" && !duel.mine);
  const finished = duels.filter((duel) => outcome(duel) !== null).slice(0, 12);

  return (
    <Stage
      id="friends-page"
      label="Friends. 好友"
      onClose={onClose}
      top={
        <p className="play-name">
          <Two en="Friends" zh="好友" gap />
        </p>
      }
    >
      <div className="friends-page">
        {note ? (
          <p className="page-note" role="status" id="friends-note">
            <Both en={note.en} zh={note.zh} />
          </p>
        ) : null}

        {joining && community.door === "open" ? (
          <AccountForms lang={lang} onDone={() => setJoining(false)} />
        ) : (
          <>
            {community.signedIn && data ? (
              <>
                <section className="me-row" id="me-row">
                  <Face kind={data.me.avatar} size={64} still={false} />
                  <span>
                    <b>{data.me.name}</b>
                    <small>
                      <Both en={`${data.friends.length} ${data.friends.length === 1 ? "friend" : "friends"}`} zh={`${data.friends.length} 位好友`} />
                    </small>
                  </span>
                  <button type="button" className="press is-red" id="find-match" onClick={() => setPick({ to: null })}>
                    <One en="Find a match" zh="找对手" />
                  </button>
                </section>

                {data.asks.length > 0 ? (
                  <Section id="asks" en="Friend requests" zh="好友申请">
                    {data.asks.map((person) => (
                      <PersonRow key={person.id} person={person} lang={lang}>
                        <button type="button" className="chip-button is-yes" data-yes={person.name} onClick={() => tell(answerFriend(person.id, true), { en: `You and ${person.name} are friends now.`, zh: `你和 ${person.name} 成为好友了。` })}>
                          <One en="Accept" zh="同意" />
                        </button>
                        <button type="button" className="chip-button" onClick={() => tell(answerFriend(person.id, false), { en: "Request removed.", zh: "已忽略。" })}>
                          <One en="No" zh="忽略" />
                        </button>
                      </PersonRow>
                    ))}
                  </Section>
                ) : null}
              </>
            ) : community.door === "open" ? (
              <section className="join-card" id="join-card">
                <span className="join-faces" aria-hidden="true">
                  {(["panda", "rabbit", "tiger", "fox"] as const).map((kind) => (
                    <Face key={kind} kind={kind} size={54} still={false} />
                  ))}
                </span>
                <h2>
                  <Both en="Meet other learners" zh="认识一起学习的人" />
                </h2>
                <p>
                  <Both en="Pick a name, find people at your level, and challenge them." zh="取个名字，找到水平相近的人，向他们发起挑战。" />
                </p>
                <button type="button" className="act primary" id="open-join" onClick={() => setJoining(true)}>
                  <Two en="Join or sign in" zh="加入或登录" />
                </button>
              </section>
            ) : community.door === "closed" ? (
              <p className="page-note" id="community-closed">
                <Both en="Accounts open soon. You can already play friends with a challenge code." zh="账号功能即将开放。现在可以先用挑战码和朋友玩。" />
              </p>
            ) : community.door === "offline" ? (
              <p className="page-note" id="community-offline">
                <Both en="Accounts could not be reached just now. Challenge codes still work." zh="暂时连不上账号服务。挑战码照样能用。" />
              </p>
            ) : null}

            {community.signedIn ? null : (
              <button type="button" className="press is-red start-duel" id="start-duel" onClick={go.play}>
                <One en="Play, then challenge a friend" zh="玩一局，挑战朋友" />
              </button>
            )}

            {waiting.length + open.length > 0 ? (
              <Section id="waiting" en="Your turn" zh="轮到你了">
                {waiting.map((duel) => (
                  <ServerRow key={duel.id} duel={duel} onPlay={() => go.game(answer(duel))} onDecline={() => tell(declineDuel(duel.id), { en: "Challenge declined.", zh: "已拒绝挑战。" })} />
                ))}
                {open.map((duel) => (
                  <DuelRow key={duel.id} duel={duel}>
                    <button type="button" className="chip-button is-yes" data-play={duel.game} onClick={() => go.game({ game: duel.game, duel })}>
                      <One en="Play" zh="应战" />
                    </button>
                  </DuelRow>
                ))}
              </Section>
            ) : null}

            <CodeBox first={code} onNote={setNote} onPlay={(duel) => go.game({ game: duel.game, duel })} />

            {community.signedIn && data ? (
              <>
                <Section id="friend-list" en="My friends" zh="我的好友" empty={data.friends.length === 0 ? { en: "No friends yet. Add someone by name, or ask one of the people below.", zh: "还没有好友。按名字添加，或者从下面的推荐里选。" } : undefined}>
                  {data.friends.map((person) => (
                    <PersonRow key={person.id} person={person} lang={lang} onMenu={() => setMenu(person)}>
                      <button type="button" className="chip-button is-yes" data-challenge={person.name} onClick={() => setPick({ to: { id: person.id, name: person.name } })}>
                        <One en="Challenge" zh="挑战" />
                      </button>
                    </PersonRow>
                  ))}
                </Section>
                <AddByName onAsk={(name) => tell(askFriend({ name }), { en: `Request sent to ${name}.`, zh: `已向 ${name} 发出申请。` })} />
                {data.suggest.length > 0 ? (
                  <Section id="suggest" en="People at your level" zh="水平相近的人">
                    {data.suggest.map((person) => (
                      <PersonRow key={person.id} person={person} lang={lang} onMenu={() => setMenu(person)}>
                        <button type="button" className="chip-button" data-ask={person.name} onClick={() => tell(askFriend({ id: person.id }), { en: `Request sent to ${person.name}.`, zh: `已向 ${person.name} 发出申请。` })}>
                          <One en="Add" zh="加好友" />
                        </button>
                        <button type="button" className="chip-button is-yes" onClick={() => setPick({ to: { id: person.id, name: person.name } })}>
                          <One en="Play" zh="比一局" />
                        </button>
                      </PersonRow>
                    ))}
                  </Section>
                ) : null}
                {data.sent.length + sent.length > 0 ? (
                  <Section id="sent" en="Waiting for them" zh="等对方">
                    {data.sent.map((person) => (
                      <PersonRow key={person.id} person={person} lang={lang}>
                        <small>
                          <One en="Asked" zh="已申请" />
                        </small>
                      </PersonRow>
                    ))}
                    {sent.map((duel) => (
                      <li key={duel.id} className="person-row">
                        <GameArt id={duel.game} />
                        <span>
                          <b>{duel.them?.name ?? <One en="Open to anyone" zh="等人应战" />}</b>
                          <small>
                            <One en={gameInfo(duel.game).en} zh={gameInfo(duel.game).zh} />
                          </small>
                        </span>
                      </li>
                    ))}
                  </Section>
                ) : null}
              </>
            ) : null}

            {finished.length > 0 ? (
              <Section id="finished" en="Results" zh="战绩">
                {finished.map((duel) => (
                  <DuelRow key={duel.id} duel={duel}>
                    <Outcome duel={duel} />
                  </DuelRow>
                ))}
              </Section>
            ) : null}

            {community.signedIn && data ? <AccountTools findable={data.me.findable} onNote={setNote} /> : null}
          </>
        )}
      </div>

      <AnimatePresence>
        {pick ? (
          <Sheet key="pick" id="pick-game" en={pick.to ? `Challenge ${pick.to.name}` : "Find a match"} zh={pick.to ? `挑战 ${pick.to.name}` : "找对手"} onClose={() => setPick(null)}>
            <div className="play-grid">
              {GAMES.map((game) => (
                <button key={game.id} type="button" className="play-option" data-pick={game.id} onClick={() => start(pick.to, game.id)}>
                  <GameArt id={game.id} />
                  <Two en={game.en} zh={game.zh} />
                </button>
              ))}
            </div>
          </Sheet>
        ) : null}
        {menu ? <PersonMenu key="menu" person={menu} friend={data?.friends.some((f) => f.id === menu.id) ?? false} onClose={() => setMenu(null)} onDone={setNote} /> : null}
      </AnimatePresence>
    </Stage>
  );
}

const answer = (duel: ServerDuel): GameStart => ({
  game: duel.game,
  serverId: duel.id,
  duel: { id: `a-${duel.id}`, via: "account", game: duel.game, lang: duel.lang, seed: duel.seed, from: "them", them: duel.them && { name: duel.them.name, avatar: duel.them.avatar }, mine: null, theirs: null, day: todayKey(), counted: false },
});

function Section({ id, en, zh, empty, children }: { id: string; en: string; zh: string; empty?: Say; children: ReactNode }) {
  return (
    <section className="friends-section" id={id}>
      <Head en={en} zh={zh} />
      {empty ? (
        <p className="left-note">
          <Both en={empty.en} zh={empty.zh} />
        </p>
      ) : (
        <ul className="person-list">{children}</ul>
      )}
    </section>
  );
}

function PersonRow({ person, lang, onMenu, children }: { person: Person; lang: Lang; onMenu?: () => void; children: ReactNode }) {
  return (
    <motion.li layout="position" className="person-row" data-person={person.name}>
      <Face kind={person.avatar} size={48} />
      <span>
        <b>{person.name}</b>
        <small>
          {lang === "zh" ? person.ratingZh : person.ratingEn}
          {person.streak > 0 ? <One en={` · ${person.streak}-day streak`} zh={` · 连续 ${person.streak} 天`} /> : null}
        </small>
      </span>
      <span className="row-acts">
        {children}
        {onMenu ? (
          <button type="button" className="dots-button" aria-label={`More about ${person.name}. 更多`} data-menu={person.name} onClick={onMenu}>
            ⋯
          </button>
        ) : null}
      </span>
    </motion.li>
  );
}

function ServerRow({ duel, onPlay, onDecline }: { duel: ServerDuel; onPlay: () => void; onDecline: () => void }) {
  return (
    <li className="person-row" data-duel={duel.id}>
      <Face kind={duel.them?.avatar ?? "cat"} size={48} />
      <span>
        <b>{duel.them?.name ?? "Echo"}</b>
        <small>
          <One en={gameInfo(duel.game).en} zh={gameInfo(duel.game).zh} />
        </small>
      </span>
      <span className="row-acts">
        <button type="button" className="chip-button is-yes" data-play={duel.game} onClick={onPlay}>
          <One en="Play" zh="应战" />
        </button>
        <button type="button" className="chip-button" onClick={onDecline}>
          <One en="No" zh="不了" />
        </button>
      </span>
    </li>
  );
}

function DuelRow({ duel, children }: { duel: Duel; children: ReactNode }) {
  return (
    <li className="person-row">
      <Face kind={duel.them?.avatar ?? "cat"} size={48} />
      <span>
        <b>{duel.them?.name ?? "Echo"}</b>
        <small>
          <One en={gameInfo(duel.game).en} zh={gameInfo(duel.game).zh} />
        </small>
      </span>
      <span className="row-acts">{children}</span>
    </li>
  );
}

function Outcome({ duel }: { duel: Duel }) {
  const verdict = outcome(duel)!;
  return (
    <span className={`outcome is-${verdict}`}>
      <b>
        {duel.mine!.points} : {duel.theirs!.points}
      </b>
      <small>
        <One en={verdict === "win" ? "Won" : verdict === "lose" ? "Lost" : "Draw"} zh={verdict === "win" ? "赢" : verdict === "lose" ? "输" : "平"} />
      </small>
    </span>
  );
}

/** Paste a message from a friend. */
function CodeBox({ first, onNote, onPlay }: { first: string; onNote: (note: Say) => void; onPlay: (duel: Duel) => void }) {
  const [text, setText] = useState(first);
  const open = (message: string) => {
    const code = decodeChallenge(message);
    if (!code) {
      onNote({ en: "No challenge in that text. Copy the whole message and paste it here.", zh: "这段文字里没有挑战。请复制整条消息再粘贴。" });
      return;
    }
    const { duel, state } = takeCode(code, todayKey());
    setText("");
    if (state === "play") onPlay(duel);
    else if (state === "own") onNote({ en: "That is your own challenge. Send it to a friend.", zh: "这是你自己发的挑战，发给朋友吧。" });
    else if (state === "answered") {
      const verdict = outcome(duel);
      onNote(verdict === "win" ? { en: `You beat ${code.name}!`, zh: `你赢了 ${code.name}！` } : verdict === "lose" ? { en: `${code.name} won this one. Ask for another!`, zh: `这局 ${code.name} 赢了，再来一局吧！` } : { en: `You and ${code.name} drew.`, zh: `你和 ${code.name} 打平了。` });
    } else onNote({ en: "You already played that one.", zh: "这个挑战你已经玩过了。" });
  };
  useEffect(() => {
    if (first) open(first);
    // Once, for the link that opened the app.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <section className="friends-section code-box" id="code-box">
      <Head en="Got a challenge code?" zh="收到挑战码？" />
      <textarea id="code-text" rows={2} value={text} placeholder="EC1.…" aria-label="Paste the message here. 把消息粘贴到这里" onChange={(event) => setText(event.target.value)} />
      <button type="button" className="act ghost" id="code-open" disabled={!text.trim()} onClick={() => open(text)}>
        <Two en="Open it" zh="打开挑战" />
      </button>
    </section>
  );
}

function AddByName({ onAsk }: { onAsk: (name: string) => void }) {
  const [name, setName] = useState("");
  return (
    <form
      className="add-form"
      id="add-form"
      onSubmit={(event) => {
        event.preventDefault();
        if (!name.trim()) return;
        onAsk(name.trim());
        setName("");
      }}
    >
      <label className="field">
        <span>
          <Both en="Add a friend by name" zh="按名字加好友" />
        </span>
        <span className="field-row">
          <input id="add-name" value={name} maxLength={30} autoCapitalize="none" onChange={(event) => setName(event.target.value)} />
          <button type="submit" className="chip-button is-yes" id="add-send" disabled={!name.trim()}>
            <One en="Add" zh="添加" />
          </button>
        </span>
      </label>
    </form>
  );
}

function PersonMenu({ person, friend, onClose, onDone }: { person: Person; friend: boolean; onClose: () => void; onDone: (note: Say) => void }) {
  const run = (promise: Promise<Answer>, good: Say) => {
    onClose();
    void promise.then((err) => onDone(err ? explain(err) : good));
  };
  return (
    <Sheet id="person-menu" en={person.name} zh="" onClose={onClose}>
      <div className="menu-list">
        {friend ? (
          <button type="button" id="menu-unfriend" onClick={() => run(unfriend(person.id), { en: `${person.name} is no longer in your friends.`, zh: `已把 ${person.name} 从好友中移除。` })}>
            <Two en="Remove from friends" zh="删除好友" />
          </button>
        ) : null}
        <button type="button" id="menu-block" onClick={() => run(block(person.id), { en: `${person.name} is blocked and cannot find you.`, zh: `已拉黑 ${person.name}，对方找不到你了。` })}>
          <Two en="Block" zh="拉黑" />
        </button>
        <button type="button" id="menu-report-name" onClick={() => run(report(person.id, "name"), { en: "Thank you. We will look at it.", zh: "谢谢，我们会查看。" })}>
          <Two en="Report a bad name" zh="举报不当名字" />
        </button>
        <button type="button" id="menu-report-cheat" onClick={() => run(report(person.id, "cheating"), { en: "Thank you. We will look at it.", zh: "谢谢，我们会查看。" })}>
          <Two en="Report cheating" zh="举报作弊" />
        </button>
      </div>
    </Sheet>
  );
}

function AccountTools({ findable, onNote }: { findable: boolean; onNote: (note: Say) => void }) {
  const [deleting, setDeleting] = useState(false);
  const [password, setPassword] = useState("");
  return (
    <section className="friends-section account-tools" id="account-tools">
      <Head en="My account" zh="我的账号" />
      <label className="check">
        <input type="checkbox" id="account-findable" checked={findable} onChange={(event) => void setFindable(event.target.checked)} />
        <span>
          <Both en="Suggest me to other learners" zh="把我推荐给其他学习者" />
        </span>
      </label>
      <div className="play-acts">
        <button type="button" className="act ghost" id="account-out" onClick={() => void signOut()}>
          <Two en="Sign out" zh="退出登录" />
        </button>
        <button type="button" className="act ghost" id="account-delete" onClick={() => setDeleting((on) => !on)}>
          <Two en="Delete account" zh="删除账号" />
        </button>
      </div>
      {deleting ? (
        <form
          className="delete-form"
          id="delete-form"
          onSubmit={(event) => {
            event.preventDefault();
            void deleteAccount(password).then((err) => {
              setPassword("");
              onNote(err ? explain(err) : { en: "Your account is deleted. Practice on this phone is untouched.", zh: "账号已删除，这台手机上的学习记录不受影响。" });
            });
          }}
        >
          <p>
            <Both en="This deletes your name, friends and challenges from our server, for good. Type your password to confirm." zh="这会从服务器上永久删除你的名字、好友和挑战。请输入密码确认。" />
          </p>
          <span className="field-row">
            <input type="password" id="delete-password" value={password} autoComplete="current-password" aria-label="Password. 密码" onChange={(event) => setPassword(event.target.value)} />
            <button type="submit" className="chip-button is-no" id="delete-confirm" disabled={password.length < 8}>
              <One en="Delete for good" zh="永久删除" />
            </button>
          </span>
        </form>
      ) : null}
    </section>
  );
}
