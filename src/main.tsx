import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import { followDeviceCalendar } from "./practice/shanghai";
import { bootTheme } from "./ui/theme";
import "./fonts.css";
import "./index.css";
import "./design.css";
import "./play.css";
import "./shell.css";

followDeviceCalendar();
bootTheme();

const root = document.getElementById("root");
if (!root) throw new Error("Missing #root");

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

// Only in the build that the iPhone simulator test makes (scripts/ios-selftest.sh).
if (import.meta.env.VITE_SELFTEST === "1") void import("./dev/selftest").then((test) => test.run());
