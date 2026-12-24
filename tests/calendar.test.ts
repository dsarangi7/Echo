import { afterEach, describe, expect, it } from "vitest";
import { SHANGHAI_TZ, addShanghaiDays, setCalendarZone, shanghaiDateKey, shanghaiInstant, shanghaiMinutes, shanghaiWeekStart } from "../src/practice/shanghai";

afterEach(() => setCalendarZone(SHANGHAI_TZ));

describe("the learner's own calendar", () => {
  const eveningInNewYork = new Date("2026-12-24T01:30:00Z");

  it("gives a learner in New York their own day, and leaves China as it was", () => {
    expect(shanghaiDateKey(eveningInNewYork)).toBe("2026-12-24");
    setCalendarZone("America/New_York");
    expect(shanghaiDateKey(eveningInNewYork)).toBe("2026-12-23");
    expect(shanghaiMinutes(eveningInNewYork)).toBe(20 * 60 + 30);
    expect(shanghaiWeekStart(eveningInNewYork)).toBe("2026-12-21");
  });

  it("finds midnight in either zone, on a daylight-saving day too", () => {
    expect(new Date(shanghaiInstant("2026-12-24", "00:00")).toISOString()).toBe("2026-12-23T16:00:00.000Z");
    setCalendarZone("America/New_York");
    expect(new Date(shanghaiInstant("2026-12-24", "00:00")).toISOString()).toBe("2026-12-24T05:00:00.000Z");
    expect(new Date(shanghaiInstant("2026-03-08", "12:00")).toISOString()).toBe("2026-03-08T16:00:00.000Z");
    expect(new Date(shanghaiInstant("2026-03-08", "00:00")).toISOString()).toBe("2026-03-08T05:00:00.000Z");
  });

  it("adds days across months and years, and ignores a zone it does not know", () => {
    expect(addShanghaiDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addShanghaiDays("2028-03-01", -1)).toBe("2028-02-29");
    setCalendarZone("Mars/Base");
    expect(shanghaiDateKey(eveningInNewYork)).toBe("2026-12-24");
  });
});
