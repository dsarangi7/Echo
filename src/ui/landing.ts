import { TABS, type Tab } from "./go";

/** Set after the cat landing is dismissed. Stays set across reloads. */
export const LANDING_DISMISSED_KEY = "echo-landing-dismissed";

/** The open tab, so a later visit opens where they left off. */
export const APP_TAB_KEY = "echo-app-tab";

type StorageLike = Pick<Storage, "getItem" | "setItem" | "removeItem"> | null;

export function readLandingDismissed(storage: StorageLike): boolean {
  try {
    return storage?.getItem(LANDING_DISMISSED_KEY) === "1";
  } catch {
    return false;
  }
}

export function writeLandingDismissed(storage: StorageLike): void {
  try {
    storage?.setItem(LANDING_DISMISSED_KEY, "1");
  } catch {
    /* Private mode can reject storage. The in-memory flag still hides it. */
  }
}

export function clearLandingDismissed(storage: StorageLike): void {
  try {
    storage?.removeItem(LANDING_DISMISSED_KEY);
  } catch {
    /* Ignore. */
  }
}

export function readAppTab(storage: StorageLike): Tab {
  try {
    const value = storage?.getItem(APP_TAB_KEY);
    return TABS.find((tab) => tab.id === value)?.id ?? "home";
  } catch {
    return "home";
  }
}

export function writeAppTab(storage: StorageLike, tab: Tab): void {
  try {
    storage?.setItem(APP_TAB_KEY, tab);
  } catch {
    /* Ignore. */
  }
}
