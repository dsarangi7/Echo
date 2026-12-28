/** Prints every HSK clip (text, pinyin, voice, file name) as JSON, from the app's own code. */
import { build } from "esbuild";
import { fileURLToPath } from "node:url";

const entry = `
import { hskClips } from "./src/hsk/clips";
import { hashText } from "./src/puzzles/random";
export default hskClips().map((clip) => ({ ...clip, id: hashText(clip.text).toString(16).padStart(8, "0") }));
`;
const out = await build({
  stdin: { contents: entry, resolveDir: fileURLToPath(new URL("..", import.meta.url)), loader: "ts" },
  bundle: true,
  write: false,
  format: "esm",
  define: { "import.meta.env.BASE_URL": '"/"' },
});
const { default: clips } = await import(`data:text/javascript;base64,${Buffer.from(out.outputFiles[0].text).toString("base64")}`);
process.stdout.write(JSON.stringify(clips));
