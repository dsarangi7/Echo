import { useGames } from "../games/store";
import { setAvatar, useCommunity, useProfile, profileStore } from "../friends/account";
import { cleanName, NAME_MAX } from "../friends/code";
import type { Lang } from "../practice/types";
import { usePracticeStreak } from "../practice/usePracticeSignals";
import { rankFor, useAllPuzzles } from "../puzzles/store";
import { Both, One, Two } from "../ui/first";
import { useGo } from "../ui/go";
import { Face } from "./Critter";
import { AvatarPick } from "./friends/AccountForms";
import { Head } from "./home/HomePanel";
import { Flame, GameArt } from "./Icons";
import { SealAlbum } from "./SealAlbum";
import { Stage } from "./play/Stage";
import { Wardrobe } from "./Wardrobe";

/** Your face and name, your numbers, your seals. */
export function ProfilePage({ lang, onClose }: { lang: Lang; onClose: () => void }) {
  const go = useGo();
  const me = useProfile();
  const community = useCommunity();
  const puzzles = useAllPuzzles();
  const games = useGames();
  const streak = usePracticeStreak();
  const rows = (["zh", "en"] as const).map((id) => ({ id, book: games[id], record: puzzles[id] })).sort((a) => (a.id === lang ? -1 : 1));
  return (
    <Stage
      id="profile-page"
      label="My profile. 我的资料"
      onClose={onClose}
      top={
        <p className="play-name">
          <Two en="My profile" zh="我的资料" gap />
        </p>
      }
    >
      <div className="friends-page">
        <section className="me-row">
          <Face kind={me.avatar} size={72} still={false} />
          <span>
            {community.signedIn ? (
              <b>{me.name}</b>
            ) : (
              <input id="profile-name" className="name-input" value={me.name} maxLength={NAME_MAX} placeholder={lang === "en" ? "你的名字" : "Your name"} aria-label="Your name. 你的名字" onChange={(event) => profileStore.edit((p) => ({ ...p, name: event.target.value.slice(0, NAME_MAX) }))} onBlur={() => profileStore.edit((p) => ({ ...p, name: cleanName(p.name) }))} />
            )}
            <small className="streak-line">
              <Flame size={16} lit={streak.current > 0} /> <Both en={`${streak.current} days in a row, best ${streak.best}`} zh={`连续 ${streak.current} 天，最长 ${streak.best} 天`} />
            </small>
          </span>
        </section>
        <AvatarPick value={me.avatar} onPick={(id) => void setAvatar(id)} />

        <section className="friends-section">
          <Head en="Ratings" zh="成绩" />
          {rows.map(({ id, book, record }) => (
            <div key={id} className="stat-group" id={`stats-${id}`}>
              <h3>{id === "zh" ? <Both en="Chinese" zh="中文" /> : <Both en="English" zh="英语" />}</h3>
              <dl>
                <Stat art="rated" en="Puzzles" zh="解题" value={`${record.rating}`} more={rankFor(record.rating)} />
                <Stat art="run" en="One incense" zh="一炷香" value={String(record.runBest)} />
                <Stat art="pairs" en="Quick pairs" zh="快手配对" value={String(book.pairsBest)} />
                <Stat art="daily" en="Daily games done" zh="完成的每日游戏" value={String(record.dailyDays.length + book.families.length + book.ink.length)} />
              </dl>
            </div>
          ))}
          <div className="stat-group">
            <h3>
              <Both en="Challenges" zh="挑战" />
            </h3>
            <dl>
              <Stat art="lesson" en="Won, lost, drawn" zh="赢、输、平" value={`${games.won} · ${games.lost} · ${games.drawn}`} />
            </dl>
          </div>
        </section>
        <div className="play">
          <SealAlbum />
        </div>
        <Wardrobe onPlus={go.plus} />
      </div>
    </Stage>
  );
}

function Stat({ art, en, zh, value, more }: { art: "rated" | "run" | "pairs" | "daily" | "lesson"; en: string; zh: string; value: string; more?: { en: string; zh: string } }) {
  return (
    <div>
      <dt>
        <GameArt id={art} />
        <span>
          <One en={en} zh={zh} />
        </span>
      </dt>
      <dd>
        {value}
        {more ? (
          <small>
            <One en={more.en} zh={`${more.zh}级`} />
          </small>
        ) : null}
      </dd>
    </div>
  );
}
