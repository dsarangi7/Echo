import { REMINDER_APP_NOTE } from "../native/reminderCopy";
import { parseReminderTime } from "../practice/shanghai";
import {
  REMINDER_DENIED,
  REMINDER_HONESTY,
  REMINDER_LABEL,
  REMINDER_ON,
  REMINDER_PASSED,
  REMINDER_UNAVAILABLE,
  reminderWaitingCopy,
  type ReminderNote,
} from "../ui/streakCopy";
import { Two } from "../ui/first";

type Props = {
  enabled: boolean;
  /** 24-hour HH:MM from useReminderSettings(). */
  time: string;
  note: ReminderNote;
  /** In the store apps the phone itself rings. */
  inApp?: boolean;
  onChange: (next: { enabled: boolean; time: string }) => void;
};

/** Some browsers append seconds. Kai's parser wants HH:MM. */
function timeFromInput(value: string): string | null {
  const withSeconds = /^(\d{1,2}:\d{2}):\d{2}$/.exec(value.trim());
  return parseReminderTime(withSeconds ? withSeconds[1] : value);
}

/** Daily reminder toggle and 24h time. Storage and delivery stay in Kai's modules. */
export function ReminderControl({ enabled, time, note, inApp = false, onChange }: Props) {
  const about = inApp ? REMINDER_APP_NOTE : REMINDER_HONESTY;
  const status =
    note === "denied"
      ? REMINDER_DENIED
      : note === "unavailable"
        ? REMINDER_UNAVAILABLE
        : note === "passed"
          ? REMINDER_PASSED
          : note === "waiting"
            ? reminderWaitingCopy(time)
            : note === "on"
              ? REMINDER_ON
              : null;

  return (
    <div className="reminder-row" id="reminder-control">
      <button
        type="button"
        id="reminder-toggle"
        className={enabled ? "reminder-toggle on" : "reminder-toggle"}
        aria-pressed={enabled}
        aria-labelledby="reminder-label"
        aria-describedby="reminder-note"
        onClick={() => onChange({ enabled: !enabled, time })}
      >
        <span aria-hidden="true" />
      </button>
      <p className="reminder-label" id="reminder-label">
        <Two en={REMINDER_LABEL.en} zh={REMINDER_LABEL.zh} />
      </p>
      <input
        id="reminder-time"
        className="reminder-time"
        type="time"
        lang="en-GB"
        step={60}
        value={time}
        aria-label="Reminder time, local"
        aria-describedby="reminder-note"
        onChange={(event) => {
          const parsed = timeFromInput(event.target.value);
          if (!parsed) return;
          onChange({ enabled, time: parsed });
        }}
      />
      <p className="reminder-note" id="reminder-note" role="status">
        {status ? (
          <>
            <Two as="span" en={status.en} zh={status.zh} />
          </>
        ) : null}
        <Two as="span" en={about.en} zh={about.zh} />
      </p>
    </div>
  );
}
