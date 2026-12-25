import { App as NativeApp } from "@capacitor/app";
import { useEffect, useRef } from "react";
import { platform } from "../native/platform";

/**
 * Android's Back button. The last screen opened closes first. With nothing open,
 * Back puts the app in the background, so the voice model stays loaded.
 */
const stack: (() => void)[] = [];

export function startBackButton(): () => void {
  if (platform() !== "android") return () => undefined;
  const handle = NativeApp.addListener("backButton", () => {
    const top = stack[stack.length - 1];
    if (top) top();
    else void NativeApp.minimizeApp();
  });
  return () => void handle.then((h) => h.remove());
}

/** While `open`, Back (and Escape, on a keyboard) calls `close`. */
export function useBack(open: boolean, close: () => void): void {
  const latest = useRef(close);
  latest.current = close;
  useEffect(() => {
    if (!open) return;
    const run = () => latest.current();
    stack.push(run);
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && stack[stack.length - 1] === run) run();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      const at = stack.indexOf(run);
      if (at !== -1) stack.splice(at, 1);
    };
  }, [open]);
}
