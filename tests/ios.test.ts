import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { APPLE_PRODUCTS, PLUS_LIFETIME, PLUS_SUBSCRIPTION, ownedApple, toAppleOffers } from "../src/plus/plans";
import { canAddToHomeScreen } from "../src/components/home/InstallTip";
import { REMINDER_APP_NOTE, REMINDER_IOS_DENIED, REMINDER_IOS_FAILED } from "../src/native/reminderCopy";

const read = (path: string) => readFileSync(path, "utf8");

describe("Echo Plus on an iPhone", () => {
  it("shows Apple's three products at Apple's price, and nothing else", () => {
    const offers = toAppleOffers([
      { identifier: "echo_plus_monthly", priceString: "$2.99" },
      { identifier: "echo_plus_lifetime", priceString: "$39.99" },
      { identifier: "something_else", priceString: "$1" },
    ]);
    expect(offers).toEqual([
      { plan: "monthly", productId: "echo_plus_monthly", price: "$2.99" },
      { plan: "lifetime", productId: "echo_plus_lifetime", price: "$39.99" },
    ]);
    expect(toAppleOffers([])).toEqual([]);
  });

  it("unlocks on a live purchase only", () => {
    const month = { productIdentifier: APPLE_PRODUCTS.monthly };
    expect(ownedApple([])).toBeNull();
    expect(ownedApple([month])).toBeNull();
    expect(ownedApple([{ ...month, isActive: false }])).toBeNull();
    expect(ownedApple([{ ...month, isActive: true }])).toBe(PLUS_SUBSCRIPTION);
    expect(ownedApple([{ ...month, isActive: false, subscriptionState: "inGracePeriod" }])).toBe(PLUS_SUBSCRIPTION);
    expect(ownedApple([{ ...month, isActive: true, revocationDate: "2026-12-01T00:00:00Z" }])).toBeNull();
    expect(ownedApple([{ productIdentifier: PLUS_LIFETIME }])).toBe(PLUS_LIFETIME);
    expect(ownedApple([{ productIdentifier: PLUS_LIFETIME, revocationDate: "2026-12-01T00:00:00Z" }])).toBeNull();
    expect(ownedApple([{ productIdentifier: "other", isActive: true }])).toBeNull();
  });
});

describe("the iPhone project", () => {
  const plist = read("ios/App/App/Info.plist");
  const project = read("ios/App/App.xcodeproj/project.pbxproj");

  it("says why it uses the microphone, in both languages", () => {
    expect(plist).toContain("NSMicrophoneUsageDescription");
    expect(read("ios/App/App/en.lproj/InfoPlist.strings")).toContain("Your voice stays on this phone.");
    expect(read("ios/App/App/zh-Hans.lproj/InfoPlist.strings")).toContain("录音只留在这台手机上。");
    // Asking for something the app does not use gets it turned away.
    expect(plist).not.toMatch(/NSCamera|NSLocation|NSContacts|NSPhoto|NSUserTracking/);
  });

  it("has the same version and name as the Android app", () => {
    const gradle = read("android/app/build.gradle");
    const [name, code] = [/versionName "([^"]+)"/.exec(gradle)![1], /versionCode (\d+)/.exec(gradle)![1]];
    expect(project.match(/MARKETING_VERSION = ([^;]+);/g)).toEqual(Array(2).fill(`MARKETING_VERSION = ${name};`));
    expect(project.match(/CURRENT_PROJECT_VERSION = ([^;]+);/g)).toEqual(Array(2).fill(`CURRENT_PROJECT_VERSION = ${code};`));
    expect(project).toContain("PRODUCT_BUNDLE_IDENTIFIER = com.ayk.echo;");
  });

  it("carries the reminder sound and Apple's privacy file", () => {
    for (const file of ["echo_meow.wav", "PrivacyInfo.xcprivacy", "InfoPlist.strings"]) expect(project).toContain(`${file} in Resources`);
    const privacy = read("ios/App/App/PrivacyInfo.xcprivacy");
    expect(privacy).toMatch(/<key>NSPrivacyTracking<\/key>\s*<false\/>/);
    expect(privacy).not.toMatch(/AudioData|EmailAddress|PhoneNumber|Location/);
  });

  it("never names the other store on an iPhone", () => {
    for (const copy of [REMINDER_APP_NOTE, REMINDER_IOS_DENIED, REMINDER_IOS_FAILED]) expect(`${copy.en} ${copy.zh}`).not.toMatch(/Google|Android|安卓/);
  });

  it("keeps the self-test out of every real build", () => {
    for (const file of ["package.json", ".github/workflows/pages.yml", "vercel.json"]) expect(read(file), file).not.toContain("SELFTEST");
    expect(read("src/main.tsx")).toContain('import.meta.env.VITE_SELFTEST === "1"');
  });
});

describe("Echo on an iPhone without the App Store", () => {
  it("explains the Home Screen only where a browser can do it", () => {
    const safari = "Mozilla/5.0 (iPhone; CPU iPhone OS 26_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.2 Mobile/15E148 Safari/604.1";
    expect(canAddToHomeScreen({ userAgent: safari, standalone: false })).toBe(true);
    expect(canAddToHomeScreen({ userAgent: safari, standalone: true })).toBe(false);
    expect(canAddToHomeScreen({ userAgent: `${safari} MicroMessenger/8.0.50` })).toBe(false);
    expect(canAddToHomeScreen({ userAgent: "Mozilla/5.0 (Linux; Android 15) AppleWebKit/537.36 Chrome/140 Mobile Safari/537.36", maxTouchPoints: 5 })).toBe(false);
    expect(canAddToHomeScreen({ userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/26 Safari/605.1.15", maxTouchPoints: 0 })).toBe(false);
    expect(canAddToHomeScreen({ userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/26 Safari/605.1.15", maxTouchPoints: 5 })).toBe(true);
  });
});
