/**
 * Today's HSK 1 lesson as text, for a coach who teaches in chat. Made by the app's own
 * question makers, so the pinyin and the answers are the curriculum's.
 *
 *   node scripts/hsk-coach.mjs                      today's lesson, without answers
 *   node scripts/hsk-coach.mjs --key                the answers to the same lesson
 *   node scripts/hsk-coach.mjs --date 2026-12-29    another day
 *   node scripts/hsk-coach.mjs --repeat 114,87      words missed last time come first in the recall
 *   node scripts/hsk-coach.mjs --repair R4          three more items of the kind that goes wrong most
 *   node scripts/hsk-coach.mjs --mock 1 [--key]     a 40-question mock test, paper number 1
 *
 * The same day always gives the same lesson. With --repeat or --repair, use the same flags for --key.
 */
import { build } from "esbuild";
import { fileURLToPath } from "node:url";

const args = process.argv.slice(2);
const flag = (name) => (args.includes(`--${name}`) ? (args[args.indexOf(`--${name}`) + 1] ?? "") : null);
const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Shanghai" }).format(new Date());
const input = {
  date: flag("date") ?? today,
  key: args.includes("--key"),
  repeat: (flag("repeat") ?? "").split(",").map(Number).filter(Boolean),
  repair: flag("repair"),
  mock: flag("mock"),
};

const out = await build({
  stdin: { contents: 'export { coachText } from "./src/hsk/coach";', resolveDir: fileURLToPath(new URL("..", import.meta.url)), loader: "ts" },
  bundle: true,
  write: false,
  format: "esm",
  jsx: "automatic",
  platform: "node",
  define: { "import.meta.env.BASE_URL": '"public/"' },
});
const { coachText } = await import(`data:text/javascript;base64,${Buffer.from(out.outputFiles[0].text).toString("base64")}`);
console.log(coachText(input));
