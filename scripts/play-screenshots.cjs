/**
 * Takes the eight Play Store phone screenshots from the real app build.
 *
 *   CAPACITOR=1 npm run build
 *   npx vite preview --port 4180 --base /     (leave it running)
 *   node scripts/play-screenshots.cjs http://localhost:4180/
 *
 * 360×720 at scale 3, so each PNG is 1080×2160. Needs Playwright with Chromium.
 */
const { chromium } = require("playwright");
const { join } = require("node:path");

const url = process.argv[2] ?? "http://localhost:4180/";
const out = join(__dirname, "../docs/play-store/phone");

(async () => {
  const browser = await chromium.launch({ args: ["--autoplay-policy=no-user-gesture-required"] });
  const open = async (lang, tab, seen = true) => {
    const context = await browser.newContext({ viewport: { width: 360, height: 720 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
    await context.addInitScript(
      ([tab, seen]) => {
        if (seen) localStorage.setItem("echo-landing-dismissed", "1");
        for (const key of ["echo-match-tip", "echo-whisper-interstitial"]) localStorage.setItem(key, "1");
        localStorage.setItem("echo-color-theme", "light");
        localStorage.setItem("echo-app-mode", tab);
        localStorage.setItem("echo-seals-seen", "[]");
      },
      [tab, seen],
    );
    const page = await context.newPage();
    await page.goto(url);
    await page.waitForTimeout(1200);
    if (seen) await page.click(`#lang-${lang}`);
    await page.waitForTimeout(1400);
    return { page, shot: (name) => page.screenshot({ path: join(out, `${name}.png`) }), close: () => context.close() };
  };

  let app = await open("zh", "practice");
  await app.shot("01-practice-zh");
  await app.close();

  app = await open("zh", "puzzles");
  await app.shot("02-puzzles");
  // The daily puzzle's second part is always "Build it". Reach it by answering the first.
  await app.page.click("#open-daily");
  for (let i = 0; i < 6; i++) {
    await app.page.waitForSelector(".puzzle:not([data-result])");
    await app.page.waitForTimeout(700);
    if ((await app.page.getAttribute(".puzzle", "data-kind")) === "order") break;
    await app.page.locator("[data-choice]").nth(i).click({ force: true });
    await app.page.waitForSelector("#verdict-next");
    await app.page.waitForTimeout(500);
    await app.page.click("#verdict-next");
  }
  await app.page.locator("[data-tile]").first().click({ force: true });
  await app.page.waitForTimeout(900);
  await app.shot("03-puzzle");
  await app.close();

  app = await open("zh", "coach");
  await app.shot("04-coach");
  await app.page.click('[data-scene="zh-tea"]');
  await app.page.waitForTimeout(900);
  await app.page.click("#coach-begin");
  await app.page.waitForSelector("#your-line .hint-switch", { timeout: 15000 });
  await app.page.waitForTimeout(1200);
  await app.shot("05-role-play");
  await app.close();

  app = await open("en", "practice");
  await app.shot("06-practice-en");
  await app.close();

  app = await open("zh", "coach");
  await app.page.evaluate(() => scrollTo(0, document.querySelector("#course-list").getBoundingClientRect().top + scrollY - 14));
  await app.page.waitForTimeout(700);
  await app.shot("07-courses");
  await app.close();

  app = await open("en", "practice", false);
  await app.shot("08-landing");
  await app.close();
  await browser.close();
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
