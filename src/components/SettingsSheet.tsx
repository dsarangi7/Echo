import { useEffect, useRef, useState } from "react";
import { platform } from "../native/platform";
import { armNativeReminder, isNativeShell, reminderArmListener, type SyncResult } from "../native/syncReminders";
import {
  REMINDER_ANDROID_BATTERY,
  REMINDER_ANDROID_DENIED,
  REMINDER_ANDROID_EXACT,
  REMINDER_ANDROID_FAILED,
  REMINDER_ANDROID_ON,
  REMINDER_IOS_DENIED,
  REMINDER_IOS_FAILED,
} from "../native/reminderCopy";
import { disableDailyReminder, enableDailyReminder, publishPracticeSnapshot } from "../practice/reminder-runtime";
import { parseReminderTime, reminderSlotPassed, saveReminderSettings } from "../practice/reminder";
import { localDateKey } from "../practice/shanghai";
import { practiceLocalStorage } from "../practice/streak";
import { useReminderSettings } from "../practice/usePracticeSignals";
import { openReminderNote } from "../ui/streakCopy";
import { useTheme } from "../ui/theme";
import { setPrefs, usePrefs } from "../ui/prefs";
import { accurateModelBundled, type VoiceModelChoice } from "../speech/model";
import { setVoiceModelChoice, voiceModelChoice } from "../speech/stt";
import { usePlus } from "../plus/store";
import { useBack } from "../ui/back";
import { HelpBlock } from "./HelpBlock";
import { Gem } from "./Icons";
import { ReminderControl } from "./ReminderControl";
import { Wardrobe } from "./Wardrobe";
import { Both, One, Two } from "../ui/first";

type Props = {
  open: boolean;
  onClose: () => void;
  onShowLanding?: () => void;
  onPlus?: () => void;
};

function alertCopy(result: SyncResult | null): { en: string; zh: string } | null {
  if (platform() === "ios") return result === "denied" ? REMINDER_IOS_DENIED : result === "failed" ? REMINDER_IOS_FAILED : null;
  if (result === "denied") return REMINDER_ANDROID_DENIED;
  if (result === "exact-denied") return REMINDER_ANDROID_EXACT;
  if (result === "failed") return REMINDER_ANDROID_FAILED;
  return null;
}

/**
 * The only daily-reminder form.
 * Web delivery stays on enableDailyReminder / disableDailyReminder.
 * The Android shell stays on armNativeReminder, which asks before it schedules.
 */
export function SettingsSheet({ open, onClose, onShowLanding, onPlus }: Props) {
  const reminder = useReminderSettings();
  const { theme, setTheme } = useTheme();
  const plus = usePlus();
  const prefs = usePrefs();
  const [voice, setVoice] = useState<VoiceModelChoice>(() => voiceModelChoice());
  const pickVoice = (next: VoiceModelChoice) => {
    setVoice(next);
    setVoiceModelChoice(next);
  };
  const panelRef = useRef<HTMLElement>(null);
  useBack(open, onClose);
  const [native, setNative] = useState(() => isNativeShell());
  const [problem, setProblem] = useState<SyncResult | null>(null);
  const [webProblem, setWebProblem] = useState<"denied" | "unavailable" | null>(null);
  const [draftTime, setDraftTime] = useState<string | null>(null);
  const time = draftTime ?? reminder.time;

  useEffect(() => {
    setNative(isNativeShell());
    return reminderArmListener((detail) => {
      setProblem(detail.result === "off" || detail.result === "skipped" ? null : detail.result);
    });
  }, []);

  useEffect(() => {
    if (draftTime && reminder.time === draftTime) setDraftTime(null);
  }, [draftTime, reminder.time]);

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    panelRef.current?.focus();
    return () => previous?.focus();
  }, [open]);

  async function apply(next: { enabled: boolean; time: string }) {
    const parsed = parseReminderTime(next.time) ?? reminder.time;
    setDraftTime(parsed);
    if (isNativeShell()) {
      const turningOn = next.enabled && !reminder.enabled;
      const result = await armNativeReminder({ enabled: next.enabled, time: parsed, test: turningOn });
      setProblem(result === "off" || result === "skipped" ? null : result);
      setWebProblem(null);
      void publishPracticeSnapshot();
      return;
    }
    setProblem(null);
    if (!next.enabled) {
      if (parsed !== reminder.time) {
        const storage = practiceLocalStorage();
        if (storage) saveReminderSettings(storage, { enabled: false, time: parsed });
      } else {
        disableDailyReminder();
      }
      setWebProblem(null);
      return;
    }
    const result = await enableDailyReminder(parsed);
    if (result.ok) setWebProblem(null);
    else if (result.reason === "denied") setWebProblem("denied");
    else setWebProblem("unavailable");
  }

  if (!open) return null;

  const alert = native ? alertCopy(problem) : null;
  const on = native && reminder.enabled && problem !== "denied" && problem !== "exact-denied" && problem !== "failed";
  const note = native
    ? "idle"
    : openReminderNote({
        enabled: reminder.enabled,
        slotPassed: reminderSlotPassed(time),
        handledToday: reminder.lastDailyDay === localDateKey(new Date()),
        problem: webProblem,
      });

  return (
    <div className="settings-backdrop" onMouseDown={onClose}>
      <section
        className="settings-sheet"
        id="settings-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-title"
        tabIndex={-1}
        ref={panelRef}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="settings-head">
          <h2 id="settings-title">
            <Both en="Settings" zh="设置" />
          </h2>
          <button type="button" className="settings-close" id="settings-close" onClick={onClose}>
            <Two en="Close" zh="关闭" />
          </button>
        </div>
        {onPlus ? (
          <button type="button" className={plus.active ? "plus-banner is-on" : "plus-banner"} id="settings-plus" onClick={onPlus}>
            <Gem size={44} />
            <span>
              <b>Echo Plus</b>
              <small>{plus.active ? <One en="Active. Manage or restore your purchase." zh="已开通。管理或恢复购买。" /> : <One en="Every role-play and course, and no limits on games." zh="全部情景和课程，游戏不限次数。" />}</small>
            </span>
          </button>
        ) : null}
        <ReminderControl inApp={native} enabled={native ? on : reminder.enabled} time={time} note={note} onChange={(next) => void apply(next)} />
        {on ? (
          <p className="reminder-alert is-on" id="reminder-android-note" role="status">
            <Two en={REMINDER_ANDROID_ON.en} zh={REMINDER_ANDROID_ON.zh} />
            {platform() === "ios" ? null : <Two as="span" en={REMINDER_ANDROID_BATTERY.en} zh={REMINDER_ANDROID_BATTERY.zh} />}
          </p>
        ) : null}
        {alert ? (
          <p className="reminder-alert" id="reminder-android-note" role="alert">
            <Two en={alert.en} zh={alert.zh} />
          </p>
        ) : null}
        <section className="theme-block" id="theme-control" aria-labelledby="theme-label">
          <p className="theme-label" id="theme-label">
            <Two en="Theme" zh="外观" />
          </p>
          <div className="theme-switch" role="group" aria-labelledby="theme-label">
            <button
              type="button"
              id="theme-dark"
              className={theme === "dark" ? "on" : undefined}
              aria-pressed={theme === "dark"}
              onClick={() => setTheme("dark")}
            >
              <Two as="span" en="Dark" zh="深色" />
            </button>
            <button
              type="button"
              id="theme-light"
              className={theme === "light" ? "on" : undefined}
              aria-pressed={theme === "light"}
              onClick={() => setTheme("light")}
            >
              <Two as="span" en="Light" zh="亮色" />
            </button>
          </div>
        </section>
        <PrefSwitch
          id="tones"
          en="Tone colors"
          zh="声调颜色"
          hint="Pinyin: 1 red, 2 amber, 3 jade, 4 indigo"
          zhHint="拼音：一声红，二声黄，三声绿，四声蓝"
          on={prefs.toneColors}
          onChange={(toneColors) => setPrefs({ toneColors })}
        />
        <PrefSwitch
          id="feedback"
          en="Sounds & vibration"
          zh="声音和振动"
          hint="Stamp, page flip, and a light buzz"
          zhHint="盖章、翻页和轻轻振动"
          on={prefs.feedback}
          onChange={(feedback) => setPrefs({ feedback })}
        />
        <PrefSwitch id="characters" en="Characters" zh="显示汉字" hint="Under the pinyin on lesson cards" zhHint="课文卡片上，拼音下面" on={prefs.characters} onChange={(characters) => setPrefs({ characters })} />
        <section className="theme-block" id="app-language" aria-labelledby="app-language-label">
          <p className="theme-label" id="app-language-label">
            <Two en="App language" zh="界面语言" />
          </p>
          <div className="theme-switch is-three" role="group" aria-labelledby="app-language-label">
            {(["auto", "en", "zh"] as const).map((id) => (
              <button key={id} type="button" id={`app-language-${id}`} className={prefs.appLanguage === id ? "on" : undefined} aria-pressed={prefs.appLanguage === id} onClick={() => setPrefs({ appLanguage: id })}>
                {id === "auto" ? <Two as="span" en="Automatic" zh="自动" /> : id === "en" ? <span>English</span> : <span>中文</span>}
              </button>
            ))}
          </div>
        </section>
        <Wardrobe onPlus={onPlus} />
        {accurateModelBundled() ? (
          <section className="theme-block" id="voice-model" aria-labelledby="voice-model-label">
            <p className="theme-label" id="voice-model-label">
              <Two en="Voice model" zh="识别模型" />
            </p>
            <div className="theme-switch" role="group" aria-labelledby="voice-model-label">
              <button
                type="button"
                id="voice-accurate"
                className={voice === "accurate" ? "on" : undefined}
                aria-pressed={voice === "accurate"}
                onClick={() => pickVoice("accurate")}
              >
                <Two as="span" en="Accurate" zh="准确" />
              </button>
              <button
                type="button"
                id="voice-fast"
                className={voice === "fast" ? "on" : undefined}
                aria-pressed={voice === "fast"}
                onClick={() => pickVoice("fast")}
              >
                <Two as="span" en="Fast" zh="快速" />
              </button>
            </div>
          </section>
        ) : null}
        {onShowLanding ? (
          <section className="theme-block" id="landing-replay" aria-labelledby="landing-replay-label">
            <p className="theme-label" id="landing-replay-label">
              <Two en="Introduction" zh="课猫介绍" />
            </p>
            <button type="button" className="act ghost landing-replay" id="show-landing" onClick={onShowLanding}>
              <Two en="Show Echo again" zh="再看课猫" />
            </button>
          </section>
        ) : null}
        <HelpBlock />
      </section>
    </div>
  );
}

function PrefSwitch({
  id,
  en,
  zh,
  hint,
  zhHint,
  on,
  onChange,
}: {
  id: string;
  en: string;
  zh: string;
  hint: string;
  zhHint: string;
  on: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <section className="theme-block pref-block" id={`pref-${id}`}>
      <p className="theme-label" id={`pref-${id}-label`}>
        <Two en={en} zh={zh} />
        <small className="pref-hint">
          <One en={hint} zh={zhHint} />
        </small>
      </p>
      <button
        type="button"
        role="switch"
        className={on ? "pref-switch on" : "pref-switch"}
        id={`pref-${id}-switch`}
        aria-checked={on}
        aria-labelledby={`pref-${id}-label`}
        onClick={() => onChange(!on)}
      >
        <i aria-hidden="true" />
      </button>
    </section>
  );
}
