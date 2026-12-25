/**
 * Takes the eight store screenshots from the real app build.
 *
 *   CAPACITOR=1 npm run build
 *   npx vite preview --port 4180 --base /     (leave it running)
 *   node scripts/play-screenshots.cjs http://localhost:4180/
 *
 * 360×720 at scale 3, so each PNG is 1080×2160. Needs Playwright with Chromium.
 *
 * For the App Store, build with CAPACITOR=ios and add "ios": 440×956 at scale 3 is 1320×2868,
 * Apple's 6.9-inch size, saved in docs/app-store/iphone-6.9.
 */
const { chromium } = require("playwright");
const { join } = require("node:path");

const url = process.argv[2] ?? "http://localhost:4180/";
const apple = process.argv[3] === "ios";
const out = join(__dirname, apple ? "../docs/app-store/iphone-6.9" : "../docs/play-store/phone");
const viewport = apple ? { width: 440, height: 956 } : { width: 360, height: 720 };

(async () => {
  const browser = await chromium.launch({ args: ["--autoplay-policy=no-user-gesture-required"] });
  const open = async (lang, seed = {}) => {
    const context = await browser.newContext({ viewport, deviceScaleFactor: 3, isMobile: true, hasTouch: true, locale: lang === "zh" ? "en-US" : "zh-CN" });
    await context.addInitScript((items) => { for (const [key, value] of Object.entries(items)) localStorage.setItem(key, value); }, {
      "echo-landing-dismissed": "1", "echo-match-tip": "1", "echo-whisper-interstitial": "1", "echo-color-theme": "light", "echo-seals-seen": "[]", "echo-practice-lang": lang, ...seed,
    });
    const page = await context.newPage();
    await page.goto(url);
    // This browser counts as the website. The store apps have the voice model inside and never show its download.
    await page.addStyleTag({ content: "#model-interstitial, #model-note { display: none !important; }" });
    await page.waitForTimeout(1500);
    return { page, shot: (name) => page.screenshot({ path: join(out, `${name}.png`) }), close: () => context.close() };
  };

  const home = async (lang, name) => {
    const app = await open(lang);
    await app.shot(name);
    await app.close();
  };
  const practice = async () => {
    const app = await open("zh");
    await app.page.click("#tab-learn");
    await app.page.waitForTimeout(900);
    await app.shot("07-learn");
    await app.page.click("#open-practice");
    await app.page.waitForTimeout(1200);
    await app.shot("02-practice-zh");
    await app.close();
  };
  const families = async () => {
    const app = await open("zh");
    await app.page.click("#home-families");
    await app.page.click("#game-begin");
    await app.page.waitForTimeout(800);
    for (const at of [1, 6, 11]) await app.page.locator("[data-tile]").nth(at).click();
    await app.page.waitForTimeout(500);
    await app.shot("03-families");
    await app.close();
  };
  const watch = async () => {
    const app = await open("zh");
    await app.page.click("#tab-watch");
    await app.page.click(".feature-card");
    await app.page.waitForTimeout(2200);
    await app.shot("04-watch");
    await app.close();
  };
  const ink = async () => {
    const app = await open("en");
    await app.page.click("#home-ink");
    await app.page.click("#game-begin");
    await app.page.waitForTimeout(700);
    const size = Number(await app.page.getAttribute("#ink-board", "data-size"));
    for (const word of { 4: ["rain", "tone"], 5: ["train", "house"], 6: ["orange", "listen"] }[size]) {
      await app.page.keyboard.type(word);
      await app.page.keyboard.press("Enter");
      await app.page.waitForTimeout(900);
    }
    await app.shot("05-ink");
    await app.close();
  };
  const rolePlay = async () => {
    const app = await open("zh");
    await app.page.click("#tab-learn");
    await app.page.click('[data-scene="zh-family"]');
    await app.page.waitForTimeout(900);
    await app.page.click("#coach-begin");
    await app.page.waitForSelector("#your-line .hint-switch", { timeout: 15000 });
    await app.page.waitForTimeout(1200);
    await app.shot("06-role-play");
    await app.close();
  };

  await Promise.all([home("zh", "01-home"), home("en", "08-home-cn"), practice(), families()]);
  await Promise.all([watch(), ink(), rolePlay()]);
  await browser.close();
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
