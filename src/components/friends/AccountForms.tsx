import { useState, type FormEvent } from "react";
import { recover, register, signIn, useCommunity, useProfile } from "../../friends/account";
import { explain } from "../../friends/api";
import { AVATARS, type AvatarId } from "../../friends/avatars";
import { copyText } from "../../friends/share";
import type { Lang } from "../../practice/types";
import { Both, One, Two } from "../../ui/first";
import { Face } from "../Critter";

type Mode = "join" | "in" | "lost";

/** Join, sign in, or use the recovery code. Only a name and a password: no email, no phone number. */
export function AccountForms({ lang, onDone }: { lang: Lang; onDone: () => void }) {
  const busy = useCommunity().busy;
  const profile = useProfile();
  const [mode, setMode] = useState<Mode>("join");
  const [name, setName] = useState(profile.name);
  const [password, setPassword] = useState("");
  const [recovery, setRecovery] = useState("");
  const [show, setShow] = useState(false);
  const [avatar, setAvatar] = useState<AvatarId>(profile.avatar);
  const [findable, setFindable] = useState(true);
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    if (mode === "join") {
      const answer = await register({ name, password, avatar, learning: lang, findable, agreed });
      if ("error" in answer) setError(answer.error);
      else setSaved(answer.recovery);
      return;
    }
    const err = mode === "in" ? await signIn(name, password) : await recover(name, recovery, password);
    if (err) setError(err);
    else onDone();
  };

  if (saved) {
    return (
      <section className="end-card join-saved" id="recovery-card">
        <h2>
          <Both en="Save your recovery code" zh="请保存找回码" />
        </h2>
        <p className="recovery-code" id="recovery-code">
          {saved}
        </p>
        <p>
          <Both en="We have no email or phone number for you. If you forget your password, this code is the only way back in. Take a screenshot." zh="我们没有你的邮箱和手机号。忘记密码时，只有这个码能找回账号。请截图保存。" />
        </p>
        <div className="play-acts">
          <button type="button" className="act ghost" id="recovery-copy" onClick={() => void copyText(saved).then(setCopied)}>
            {copied ? <Two en="Copied" zh="已复制" /> : <Two en="Copy" zh="复制" />}
          </button>
          <button type="button" className="act primary" id="recovery-done" onClick={onDone}>
            <Two en="I saved it" zh="我保存好了" />
          </button>
        </div>
      </section>
    );
  }

  return (
    <form className="join-form" id="join-form" onSubmit={(event) => void submit(event)}>
      <div className="lang-switch join-switch" role="group" aria-label="Account. 账号">
        {(["join", "in"] as const).map((id) => (
          <button key={id} type="button" id={`mode-${id}`} className={mode === id ? "on" : undefined} aria-pressed={mode === id} onClick={() => setMode(id)}>
            {id === "join" ? <Two en="New here" zh="新朋友" /> : <Two en="Sign in" zh="登录" />}
          </button>
        ))}
      </div>
      {mode === "join" ? <AvatarPick value={avatar} onPick={setAvatar} /> : null}
      <label className="field">
        <span>
          <Both en="Name" zh="名字" />
        </span>
        <input id="join-name" value={name} maxLength={30} autoComplete="username" autoCapitalize="none" required onChange={(event) => setName(event.target.value)} />
      </label>
      {mode === "lost" ? (
        <label className="field">
          <span>
            <Both en="Recovery code" zh="找回码" />
          </span>
          <input id="join-recovery" value={recovery} maxLength={30} autoComplete="off" autoCapitalize="none" required placeholder="xxxx-xxxx-xxxx" onChange={(event) => setRecovery(event.target.value)} />
        </label>
      ) : null}
      <label className="field">
        <span>
          <Both en={mode === "lost" ? "New password, 8 characters or more" : "Password, 8 characters or more"} zh={mode === "lost" ? "新密码，至少八位" : "密码，至少八位"} />
        </span>
        <span className="field-row">
          <input id="join-password" type={show ? "text" : "password"} value={password} maxLength={200} minLength={8} autoComplete={mode === "in" ? "current-password" : "new-password"} required onChange={(event) => setPassword(event.target.value)} />
          <button type="button" className="slow-chip" aria-pressed={show} onClick={() => setShow((on) => !on)}>
            <One en={show ? "Hide" : "Show"} zh={show ? "隐藏" : "显示"} />
          </button>
        </span>
      </label>
      {mode === "join" ? (
        <>
          <label className="check">
            <input type="checkbox" id="join-findable" checked={findable} onChange={(event) => setFindable(event.target.checked)} />
            <span>
              <Both en="Suggest me to other learners. They see my name, face, ratings and streak." zh="把我推荐给其他学习者。他们能看到我的名字、头像、等级分和连续天数。" />
            </span>
          </label>
          <label className="check">
            <input type="checkbox" id="join-agreed" checked={agreed} onChange={(event) => setAgreed(event.target.checked)} />
            <span>
              <Both en="I am 16 or older. I will use a friendly name and play fair." zh="我已满 16 岁，会用友善的名字，公平游戏。" />
            </span>
          </label>
        </>
      ) : null}
      {error ? (
        <p className="form-error" role="alert" id="join-error">
          <Both en={explain(error).en} zh={explain(error).zh} />
        </p>
      ) : null}
      <button type="submit" className="act primary" id="join-submit" disabled={busy || (mode === "join" && !agreed)}>
        {busy ? <Two en="One moment…" zh="请稍等…" /> : mode === "join" ? <Two en="Join" zh="加入" /> : mode === "in" ? <Two en="Sign in" zh="登录" /> : <Two en="Set the new password" zh="设置新密码" />}
      </button>
      {mode === "in" ? (
        <button type="button" className="quiet-link" id="mode-lost" onClick={() => setMode("lost")}>
          <Both en="Forgot the password?" zh="忘记密码了？" />
        </button>
      ) : null}
      <p className="left-note">
        <Both en="No email and no phone number. There is no chat, so nobody can message you." zh="不用邮箱，不用手机号。这里没有聊天，没人能给你发消息。" />{" "}
        <a href={`${import.meta.env.BASE_URL}privacy/`} target="_blank" rel="noreferrer">
          <One en="Privacy" zh="隐私政策" />
        </a>
      </p>
    </form>
  );
}

export function AvatarPick({ value, onPick }: { value: AvatarId; onPick: (id: AvatarId) => void }) {
  return (
    <div className="avatar-pick" role="radiogroup" aria-label="Choose a face. 选头像">
      {AVATARS.map((avatar) => (
        <button key={avatar.id} type="button" role="radio" aria-checked={avatar.id === value} aria-label={`${avatar.en}. ${avatar.zh}`} data-avatar={avatar.id} className={avatar.id === value ? "on" : undefined} onClick={() => onPick(avatar.id)}>
          <Face kind={avatar.id} size={52} />
        </button>
      ))}
    </div>
  );
}
