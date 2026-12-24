import { readFileSync, readdirSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { BottomNav } from "../src/components/home/Bars";
import { TABS } from "../src/ui/go";
import { APP_TAB_KEY, readAppTab } from "../src/ui/landing";

describe("five tabs at the bottom", () => {
  const html = renderToStaticMarkup(createElement(BottomNav, { tab: "home", onTab: () => undefined, badge: 2 }));
  it("are Home, Puzzles, Learn, Watch, More, in that order", () => {
    expect(TABS.map((tab) => tab.id)).toEqual(["home", "puzzles", "learn", "watch", "more"]);
    const at = TABS.map((tab) => html.indexOf(`id="tab-${tab.id}"`));
    expect(at.every((i) => i > 0)).toBe(true);
    expect([...at].sort((a, b) => a - b)).toEqual(at);
  });
  it("remember the tab, and fall back to Home", () => {
    const saved = (value: string | null) => readAppTab({ getItem: (key: string) => (key === APP_TAB_KEY ? value : null) } as never);
    expect(saved("puzzles")).toBe("puzzles");
    expect(saved("watch")).toBe("watch");
    expect(saved("coach")).toBe("home");
    expect(saved(null)).toBe("home");
  });
});

describe("pinyin font", () => {
  const css = readFileSync("src/fonts.css", "utf8");
  const faces = css.split("@font-face").slice(1).filter((face) => face.includes("Fraunces"));
  const covers = (face: string, code: number) =>
    [...(/unicode-range:\s*([^;]+);/.exec(face)?.[1] ?? "").matchAll(/U\+([0-9A-F]+)(?:-([0-9A-F]+))?/gi)].some(([, a, b]) => code >= parseInt(a!, 16) && code <= parseInt(b ?? a!, 16));

  it("covers every toned vowel, and never a loose accent", () => {
    for (const ch of "āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜü") expect(faces.some((face) => covers(face, ch.codePointAt(0)!)), ch).toBe(true);
    // Claiming loose accents makes Chromium split ā and draw the mark over the wrong letter.
    for (const mark of [0x300, 0x301, 0x304, 0x308, 0x30c]) expect(faces.some((face) => covers(face, mark)), mark.toString(16)).toBe(false);
  });
});

describe("own name, own look", () => {
  it("does not borrow another product's name anywhere in the app", () => {
    const walk = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? walk(`${dir}/${f.name}`) : [`${dir}/${f.name}`]));
    for (const file of walk("src").filter((f) => /\.(tsx?|css|json)$/.test(f) && !f.endsWith("en-guess.json"))) expect(readFileSync(file, "utf8"), file).not.toMatch(/chess|duolingo/i);
  });
  it("stops moving for people who ask for less motion", () => {
    for (const file of ["src/play.css", "src/shell.css"]) expect(readFileSync(file, "utf8"), file).toContain("prefers-reduced-motion: reduce");
  });
});
