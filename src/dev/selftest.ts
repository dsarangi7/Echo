import { platform } from "../native/platform";
import { gradeTranscript } from "../practice/score";
import type { Lang } from "../practice/types";
import { resampleTo16k } from "../speech/resample";
import { requestMicrophone } from "../speech/record";
import { ensureModel, transcribe } from "../speech/stt";
import enPack from "../data/pack-en.json";
import zhPack from "../data/pack-zh.json";

/**
 * Runs inside the real app on a simulator and reports on the console, one line per check:
 *   ECHO_TEST ok|FAIL <name> <detail>
 *   ECHO_SHOT <name>       take a screenshot now
 *   ECHO_DONE
 */
const say = (line: string) => console.log(line);
const wait = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));
const clip = (lang: Lang, index: number) => `${import.meta.env.BASE_URL}audio/${lang}/${String(index).padStart(3, "0")}.mp3`;

async function check(name: string, work: () => Promise<string>): Promise<void> {
  try {
    const late = wait(90_000).then(() => Promise.reject(new Error("no answer in 90 s")));
    say(`ECHO_TEST ok ${name} ${await Promise.race([work(), late])}`);
  } catch (err) {
    say(`ECHO_TEST FAIL ${name} ${err instanceof Error ? `${err.name}: ${err.message}` : String(err)}`);
  }
}

async function tap(selector: string): Promise<void> {
  for (let i = 0; i < 40; i++) {
    const node = document.querySelector<HTMLElement>(selector);
    if (node) {
      node.click();
      return wait(900);
    }
    await wait(150);
  }
  throw new Error(`nothing at ${selector}`);
}

async function shot(name: string): Promise<void> {
  await wait(500);
  say(`ECHO_SHOT ${name}`);
  // The runner looks once a second, and a picture can take a few more.
  await wait(7000);
}

async function heard(lang: Lang, index: number): Promise<string> {
  const context = new AudioContext();
  const decoded = await context.decodeAudioData(await (await fetch(clip(lang, index))).arrayBuffer());
  const audio = resampleTo16k(decoded.getChannelData(0), decoded.sampleRate);
  await context.close();
  const line = lang === "en" ? enPack[index]!.en : zhPack[index]!.zh;
  const start = performance.now();
  const text = await transcribe(audio, lang, line);
  const grade = gradeTranscript(lang, line, text);
  const report = `${grade.good}/${grade.total} in ${((performance.now() - start) / 1000).toFixed(1)}s: ${line} -> ${text}`;
  if (grade.good < grade.total * 0.7) throw new Error(report);
  return report;
}

export async function run(): Promise<void> {
  await wait(1500);
  await check("where", async () => `${platform()} ${location.origin} secure=${isSecureContext} mic-api=${Boolean(navigator.mediaDevices)} ${navigator.userAgent.replace(/.*(iPhone OS [\d_]+).*/, "$1")}`);
  await check("page-fits", async () => {
    if (document.documentElement.scrollWidth > innerWidth) throw new Error(`${document.documentElement.scrollWidth} > ${innerWidth}`);
    return `${innerWidth}x${innerHeight} top=${getComputedStyle(document.documentElement).getPropertyValue("--safe-area-inset-top")}`;
  });
  await shot("1-welcome");
  await check("home", async () => (await tap("#landing-start"), document.querySelector("#home-play") ? "opens" : Promise.reject(new Error("no home"))));
  await shot("2-home");
  await check("hear-it", () =>
    new Promise<string>((done, fail) => {
      const audio = new Audio(clip("zh", 140));
      audio.onended = () => done(`played ${audio.duration.toFixed(1)}s`);
      audio.onerror = () => fail(new Error(`media error ${audio.error?.code}`));
      audio.play().catch(fail);
    }),
  );
  await check("model", async () => {
    const start = performance.now();
    await ensureModel();
    return `loaded in ${((performance.now() - start) / 1000).toFixed(1)}s`;
  });
  await check("say-it-en", () => heard("en", 0));
  await check("say-it-zh", () => heard("zh", 140));
  await check("microphone", async () => {
    // The way the app asks. After Hear it, an iPhone refuses to record until the sound mode is switched.
    const stream = await requestMicrophone();
    const label = stream.getAudioTracks()[0]?.label ?? "no track";
    stream.getTracks().forEach((track) => track.stop());
    return label;
  });
  await check("buttons", async () => {
    // As a learner does it: hear the line, then say it. The simulator's microphone hears a quiet room.
    await tap("#tab-learn");
    await tap("#open-practice");
    await tap("#hear");
    await wait(2500);
    await tap("#say");
    const live = document.querySelector("#say")?.className ?? "";
    const problem = document.querySelector("#err")?.textContent?.trim();
    if (problem) throw new Error(problem);
    if (!/live|listening/.test(live)) throw new Error(`Say it is "${live}"`);
    await shot("0-listening");
    await tap("#say");
    await wait(1500);
    return `listening, then: ${document.querySelector("#notice-heard, #err")?.textContent?.trim().slice(0, 80) || "stopped"}`;
  });
  await tap("#practice-back").catch(() => undefined);
  const screens: [string, string[]][] = [
    ["3-lesson", ["#tab-learn", "#open-practice"]],
    ["4-puzzles", ["#practice-back", "#tab-puzzles"]],
    ["5-watch", ["#tab-watch"]],
    ["6-plus", ["#tab-home", "#open-plus"]],
    ["7-settings", ["#plus-close", "#tab-more", "#more-settings"]],
    ["8-families", ["#settings-close", "#tab-home", "#home-families", "#game-begin"]],
    ["9-trail", ["#game-play-close", "#home-solve"]],
    ["9-trail-puzzle", ["#trail-play"]],
  ];
  for (const [name, taps] of screens) {
    await check(name, async () => {
      for (const selector of taps) await tap(selector);
      // Apple turns an app away for naming another phone or store.
      const other = /Google|Android|安卓/.exec(document.body.innerText);
      if (other) throw new Error(`says "${other[0]}"`);
      if (/downloading|正在下载/.test(document.body.innerText) || document.querySelector("#model-interstitial")) throw new Error("talks about a download");
      return "opens";
    });
    await shot(name);
  }
  say("ECHO_DONE");
}
