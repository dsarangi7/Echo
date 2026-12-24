/**
 * Calendar math for practice days, the streak and the daily puzzle.
 *
 * The app was first made for China, so the default calendar, and every name here, is
 * Asia/Shanghai (UTC+8, no daylight-saving time). On a device the app and its service
 * worker call `followDeviceCalendar()`, so a learner in New York gets a new day at their
 * own midnight. In China nothing changes.
 */

export const SHANGHAI_TZ = "Asia/Shanghai";

const DAY = /^\d{4}-\d{2}-\d{2}$/;

const dateFormat = (timeZone: string) => new Intl.DateTimeFormat("en-US", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" });
const clockFormat = (timeZone: string) => new Intl.DateTimeFormat("en-GB", { timeZone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" });

let zone: string = SHANGHAI_TZ;
let dateParts = dateFormat(zone);
let clockParts = clockFormat(zone);

export function setCalendarZone(next: string): void {
  try {
    const date = dateFormat(next);
    const clock = clockFormat(next);
    zone = next;
    dateParts = date;
    clockParts = clock;
  } catch {
    /* An unknown zone name keeps the calendar that works. */
  }
}

export function followDeviceCalendar(): void {
  setCalendarZone(new Intl.DateTimeFormat().resolvedOptions().timeZone || SHANGHAI_TZ);
}

/** YYYY-MM-DD in Asia/Shanghai. */
export function shanghaiDateKey(now: Date): string {
  const parts = dateParts.formatToParts(now);
  const year = parts.find((part) => part.type === "year")?.value ?? "0000";
  const month = parts.find((part) => part.type === "month")?.value ?? "01";
  const day = parts.find((part) => part.type === "day")?.value ?? "01";
  return `${year}-${month}-${day}`;
}

/** Minutes after midnight in Asia/Shanghai, 0–1439. */
export function shanghaiMinutes(now: Date): number {
  const parts = clockParts.formatToParts(now);
  let hour = Number(parts.find((part) => part.type === "hour")?.value);
  const minute = Number(parts.find((part) => part.type === "minute")?.value);
  if (hour === 24) hour = 0;
  if (!Number.isFinite(hour) || !Number.isFinite(minute)) return 0;
  return hour * 60 + minute;
}

export function isShanghaiDayKey(value: string): boolean {
  return DAY.test(value);
}

/** Move a calendar day by `delta` days. Pure date math, so no time zone can shift it. */
export function addShanghaiDays(day: string, delta: number): string {
  const [year, month, date] = day.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, date + delta)).toISOString().slice(0, 10);
}

/**
 * Epoch milliseconds for HH:MM on a calendar day in the app's zone.
 * `time` is 24-hour "HH:MM" or "H:MM".
 */
export function shanghaiInstant(day: string, time: string): number {
  const parsed = parseClock(time);
  const [year, month, date] = day.split("-").map(Number);
  if (!parsed || !isShanghaiDayKey(day)) return Number.NaN;
  const wall = Date.UTC(year, month - 1, date, parsed.hour, parsed.minute, 0, 0);
  if (zone === SHANGHAI_TZ) return wall - 8 * 3_600_000;
  // What the zone's clock shows at a first guess gives the offset. Twice, for daylight-saving days.
  const shownAt = (instant: number) => {
    const [y, m, d] = shanghaiDateKey(new Date(instant)).split("-").map(Number);
    return Date.UTC(y, m - 1, d) + shanghaiMinutes(new Date(instant)) * 60_000;
  };
  const guess = wall - (shownAt(wall) - wall);
  return guess - (shownAt(guess) - wall);
}

/** 0 = Monday … 6 = Sunday. 2024-01-01 was a Monday. */
export function daysFromMonday(day: string): number {
  const [year, month, date] = day.split("-").map(Number);
  const diff = Math.round((Date.UTC(year, month - 1, date) - Date.UTC(2024, 0, 1)) / 86_400_000);
  return ((diff % 7) + 7) % 7;
}

/** Monday YYYY-MM-DD of the Shanghai week that contains `now`. */
export function shanghaiWeekStart(now: Date): string {
  const today = shanghaiDateKey(now);
  return addShanghaiDays(today, -daysFromMonday(today));
}

export function parseClock(value: string): { hour: number; minute: number } | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(value.trim());
  if (!match) return null;
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (!Number.isInteger(hour) || !Number.isInteger(minute)) return null;
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) return null;
  return { hour, minute };
}

/** Normalize a clock time to HH:MM, or null when it is not a real time. */
export function parseReminderTime(value: string): string | null {
  const clock = parseClock(value);
  if (!clock) return null;
  return `${String(clock.hour).padStart(2, "0")}:${String(clock.minute).padStart(2, "0")}`;
}

export function reminderMinutes(time: string): number | null {
  const clock = parseClock(time);
  if (!clock) return null;
  return clock.hour * 60 + clock.minute;
}

/**
 * Device-local clock for the daily reminder. Practice streaks stay on the
 * Asia/Shanghai calendar; only the alarm hour follows this phone or computer.
 */
export function localDateKey(now: Date): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/** Minutes after midnight on the device clock, 0–1439. */
export function localMinutes(now: Date): number {
  return now.getHours() * 60 + now.getMinutes();
}

/** Move a device-local calendar day by `delta` days. Noon avoids a DST midnight. */
export function addLocalDays(day: string, delta: number): string {
  const [year, month, date] = day.split("-").map(Number);
  if (!isShanghaiDayKey(day)) return day;
  return localDateKey(new Date(year, month - 1, date + delta, 12, 0, 0, 0));
}

/** Epoch milliseconds for HH:MM on a device-local calendar day. */
export function localInstant(day: string, time: string): number {
  const parsed = parseClock(time);
  const [year, month, date] = day.split("-").map(Number);
  if (!parsed || !isShanghaiDayKey(day)) return Number.NaN;
  return new Date(year, month - 1, date, parsed.hour, parsed.minute, 0, 0).getTime();
}

const DAY_KEY = /^\d{4}-\d{2}-\d{2}$/;

export function normalizePracticeDays(days: readonly string[]): string[] {
  const unique = new Set<string>();
  for (const day of days) {
    if (DAY_KEY.test(day)) unique.add(day);
  }
  return [...unique].sort().slice(-400);
}

export function laterDay(a: string | null, b: string | null): string | null {
  if (!a) return b;
  if (!b) return a;
  return a > b ? a : b;
}

export function countDaysInRange(days: readonly string[], start: string, end: string): number {
  let count = 0;
  for (const day of days) {
    if (day >= start && day <= end) count += 1;
  }
  return count;
}
