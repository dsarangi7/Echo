import { describe, expect, it } from "vitest";
import {
  APP_TAB_KEY,
  LANDING_DISMISSED_KEY,
  clearLandingDismissed,
  readAppTab,
  readLandingDismissed,
  writeAppTab,
  writeLandingDismissed,
} from "../src/ui/landing";

function memory(): Storage {
  const bag = new Map<string, string>();
  return {
    get length() {
      return bag.size;
    },
    clear: () => bag.clear(),
    getItem: (key) => bag.get(key) ?? null,
    key: (index) => [...bag.keys()][index] ?? null,
    removeItem: (key) => {
      bag.delete(key);
    },
    setItem: (key, value) => {
      bag.set(key, value);
    },
  };
}

describe("echo landing", () => {
  it("shows once, then stays dismissed across reloads", () => {
    const store = memory();
    expect(readLandingDismissed(store)).toBe(false);
    expect(readLandingDismissed(null)).toBe(false);
    writeLandingDismissed(store);
    expect(store.getItem(LANDING_DISMISSED_KEY)).toBe("1");
    expect(readLandingDismissed(store)).toBe(true);
    clearLandingDismissed(store);
    expect(readLandingDismissed(store)).toBe(false);
  });

  it("remembers the open tab", () => {
    const store = memory();
    expect(readAppTab(store)).toBe("home");
    expect(readAppTab(null)).toBe("home");
    writeAppTab(store, "learn");
    expect(store.getItem(APP_TAB_KEY)).toBe("learn");
    expect(readAppTab(store)).toBe("learn");
    store.setItem(APP_TAB_KEY, "nope");
    expect(readAppTab(store)).toBe("home");
  });
});
