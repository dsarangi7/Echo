import { Capacitor } from "@capacitor/core";

export type Platform = "android" | "ios" | "web";

/** Where this copy of Echo runs: the Play Store app, the iPhone app, or a browser. */
export function platform(): Platform {
  try {
    if (!Capacitor.isNativePlatform()) return "web";
    const name = Capacitor.getPlatform();
    return name === "android" || name === "ios" ? name : "web";
  } catch {
    return "web";
  }
}

/** True in both store apps. Their clips and voice model are inside the app. */
export const inStoreApp = (): boolean => platform() !== "web";
