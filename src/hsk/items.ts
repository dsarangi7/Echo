import { pick, sample, seeded, shuffle, type Rng } from "../puzzles/random";
import { bank } from "./bank";
import { hskClipUrl, lineOf } from "./lexicon";
import type { ErrorTag, Line, QuizItem } from "./types";

/**
 * The six HSK item makers. Each is a pure function of (words the learner has met, seed).
 * `known` limits an item to those words. Null, as in a mock test, allows the whole curriculum.
 * An item's id is "tag:base:seed" and always makes the same item again.
 */
export type Known = ReadonlySet<number> | null;
export type MakeOptions = {
  /** Make this one item, for a repair drill. */
  only?: string;
  /** Leave these out while something else is left. */
  avoid?: ReadonlySet<string>;
};
export type Maker = (known: Known, seed: string, options?: MakeOptions) => QuizItem | null;

const cache = new Map<string, Line>();
/** Parsed once. Sources are the bank's own strings. */
export function read(source: string): Line {
  let line = cache.get(source);
  if (!line) cache.set(source, (line = lineOf(source)));
  return line;
}

export const fits = (known: Known, line: Line) => known === null || line.ids.every((id) => known.has(id));

export const baseOf = (id: string) => id.split(":").slice(0, 2).join(":");

function choose<T extends { base: string }>(rng: Rng, list: readonly T[], options: MakeOptions = {}): T | null {
  if (options.only) return list.find((one) => one.base === options.only) ?? null;
  const fresh = options.avoid ? list.filter((one) => !options.avoid!.has(one.base)) : list;
  const from = fresh.length > 0 ? fresh : list;
  return from.length > 0 ? pick(rng, from) : null;
}

/** Puts the right option in a random place. */
function deal<T>(rng: Rng, right: T, wrong: readonly T[]): { all: [T, T, T]; answer: 0 | 1 | 2 } {
  const order = shuffle(rng, [right, wrong[0]!, wrong[1]!]) as [T, T, T];
  return { all: order, answer: order.indexOf(right) as 0 | 1 | 2 };
}

const unique = (ids: number[]) => [...new Set(ids)];

/* ---------- L1 and R1: a sentence and three pictures ---------- */

type Shown = { base: string; group: number; line: Line; pic: string };
const SHOWN: Shown[] = bank.pictures.flatMap((group, g) => group.lines.map((row, i) => ({ base: `${group.id}.${i}`, group: g, line: read(`${row.zh} | ${row.en}`), pic: row.pic })));

/** He, she, 个 and the like. They rarely decide a picture. */
const SMALL = new Set([...bank.kinds.people!.filter((id) => id < 50), ...bank.kinds.small!]);
const PEOPLE = new Set(["he", "she", "dad", "mum", "boy", "girl"]);
/** The person stays the same in all three pictures, so only the words can decide. */
function samePerson(pic: string, as: string): string {
  // In the family group the person is the answer.
  if (as.startsWith("kin:")) return pic;
  const who = as.split(":").find((part) => PEOPLE.has(part));
  return who ? pic.split(":").map((part) => (PEOPLE.has(part) ? who : part)).join(":") : pic;
}

function pictureItem(tag: "L1" | "R1", known: Known, seed: string, options: MakeOptions = {}): QuizItem | null {
  const rng = seeded(`${tag}:${seed}`);
  const base = (row: Shown) => `${tag}:${row.base}`;
  const usable = SHOWN.filter((row) => fits(known, row.line)).filter((row, _, all) => all.some((other) => other.group === row.group && other !== row));
  // Pick the group first, so a big group does not crowd out a small one.
  const groups = shuffle(rng, unique(usable.map((row) => row.group)));
  const fresh = groups.filter((g) => usable.some((row) => row.group === g && !options.avoid?.has(base(row))));
  const unusedGroup = fresh.find((g) => !usable.some((row) => row.group === g && options.avoid?.has(base(row))));
  const group = unusedGroup ?? fresh[0] ?? groups[0];
  const right = choose(rng, (options.only ? SHOWN : usable.filter((row) => row.group === group)).map((row) => ({ ...row, base: base(row) })), options);
  if (!right) return null;
  // A picture may show a word that was not taught yet: the learner only has to see that it does not fit.
  const others = SHOWN.filter((row) => row.group === right.group && row.pic !== right.pic).map((row) => ({ ...row, pic: samePerson(row.pic, right.pic) }));
  const share = (row: Shown) => row.line.ids.filter((id) => right.line.ids.includes(id)).length;
  const wrong = shuffle(rng, others.filter((row) => row.pic !== right.pic)).sort((a, b) => share(b) - share(a)).slice(0, 4);
  const [a, b] = sample(rng, wrong, 2);
  if (!a || !b) return null;
  const { all, answer } = deal(rng, right.pic, [a.pic, b.pic]);
  const telling = right.line.ids.filter((id) => !a.line.ids.includes(id) || !b.line.ids.includes(id));
  const named = telling.filter((id) => !SMALL.has(id));
  const focus = named.length > 0 ? named : telling;
  return {
    id: `${right.base}:${seed}`,
    tag,
    prompt: right.line.zh,
    options: all,
    answer,
    explanation: bank.pictures[right.group]!.why,
    sourceWordIds: right.line.ids,
    focusIds: (focus.length > 0 ? focus : right.line.ids).slice(-2),
    line: right.line,
    ...(tag === "L1" ? { audio: hskClipUrl(right.line.zh), audioPinyin: right.line.py } : {}),
  };
}

/** R1 with two people: the same two actions swapped, and one action changed. */
function pairItem(known: Known, seed: string): QuizItem | null {
  const rng = seeded(`R1pair:${seed}`);
  const acts = bank.pairs.acts.map((row) => row.split(" | ")).filter(([zh]) => fits(known, read(zh!)));
  const people = bank.pairs.people.map((row) => row.split(" | ")).filter(([zh]) => fits(known, read(zh!)));
  if (acts.length < 3 || people.length < 2) return null;
  const [one, two] = sample(rng, people, 2) as [string[], string[]];
  const [first, second, third] = sample(rng, acts, 3) as [string[], string[], string[]];
  const pic = (a: string[], b: string[]) => `do:${one[2]}:${a[2]}|do:${two[2]}:${b[2]}`;
  const english = `${one[1]} ${first[1]}, ${two[1]} ${second[1]}.`;
  const line = lineOf(`${one[0]} ${first[0]} ， ${two[0]} ${second[0]} 。 | ${english.charAt(0).toUpperCase()}${english.slice(1)}`);
  const { all, answer } = deal(rng, pic(first, second), [pic(second, first), pic(first, third)]);
  return {
    id: `R1:pair:${seed}`,
    tag: "R1",
    prompt: line.zh,
    options: all,
    answer,
    explanation: bank.pairs.why,
    sourceWordIds: line.ids,
    focusIds: unique([...read(first[0]!).ids, ...read(second[0]!).ids]).slice(0, 2),
    line,
  };
}

export const makeL1: Maker = (known, seed, options) => pictureItem("L1", known, seed, options);
export const makeR1: Maker = (known, seed, options) => {
  const pairWanted = options?.only === "R1:pair" || (!options?.only && !options?.avoid?.has("R1:pair") && seeded(`R1kind:${seed}`)() < 0.45);
  return (pairWanted ? pairItem(known, seed) : null) ?? pictureItem("R1", known, seed, options?.only === "R1:pair" ? {} : options);
};

/* ---------- L2 and R2: a question and three replies ---------- */

type Asked = { base: string; ask: Line; answers: Line[]; cat: string; vs: string[] };
const ASKED: Asked[] = bank.questions.map((row, i) => ({ base: `q${i}`, ask: read(row.q), answers: row.a.map(read), cat: row.cat, vs: row.vs }));
const ASKING = new Set([...bank.kinds.ask!, 50, 200, 210]);

function replyItem(tag: "L2" | "R2", known: Known, seed: string, options: MakeOptions = {}): QuizItem | null {
  const rng = seeded(`${tag}:${seed}`);
  const wrongFor = (row: Asked) => row.vs.map((cat) => bank.replies[cat]!.map(read).filter((line) => fits(known, line))).filter((list) => list.length > 0);
  const usable = ASKED.filter((row) => fits(known, row.ask) && row.answers.some((line) => fits(known, line)) && wrongFor(row).flat().length >= 2);
  const row = choose(rng, usable.map((one) => ({ ...one, base: `${tag}:${one.base}` })), options);
  if (!row) return null;
  const right = pick(rng, row.answers.filter((line) => fits(known, line)));
  // Two different kinds of wrong reply when there are two.
  const kinds = shuffle(rng, wrongFor(row));
  const a = pick(rng, kinds[0]!);
  const b = kinds[1] ? pick(rng, kinds[1]) : pick(rng, kinds[0]!.filter((line) => line !== a));
  const { all, answer } = deal(rng, right, [a, b]);
  const asking = row.ask.ids.filter((id) => ASKING.has(id));
  return {
    id: `${row.base}:${seed}`,
    tag,
    prompt: row.ask.zh,
    options: all.map((line) => line.zh) as QuizItem["options"],
    optionLines: all,
    answer,
    explanation: bank.why[row.cat]!,
    sourceWordIds: unique([...row.ask.ids, ...right.ids]),
    focusIds: (asking.length > 0 ? asking : row.ask.ids).slice(0, 2),
    line: row.ask,
    ...(tag === "L2" ? { audio: hskClipUrl(row.ask.zh), audioPinyin: row.ask.py } : {}),
  };
}

export const makeL2: Maker = (known, seed, options) => replyItem("L2", known, seed, options);
export const makeR2: Maker = (known, seed, options) => replyItem("R2", known, seed, options);

/* ---------- R3: one gap, three words ---------- */

const GAPS = bank.gaps.map((row, i) => ({ base: `R3:g${i}`, row, line: read(`${row.zh} | ${row.en}`), right: read(row.a), wrong: row.no.map(read) }));

export const makeR3: Maker = (known, seed, options) => {
  const rng = seeded(`R3:${seed}`);
  const gap = choose(rng, GAPS.filter((one) => [one.line, one.right, ...one.wrong].every((line) => fits(known, line))), options);
  if (!gap) return null;
  const { all, answer } = deal(rng, gap.right, gap.wrong);
  return {
    id: `${gap.base}:${seed}`,
    tag: "R3",
    prompt: gap.line.zh,
    options: all.map((line) => line.zh) as QuizItem["options"],
    optionLines: all,
    answer,
    explanation: gap.row.why,
    sourceWordIds: unique([...gap.line.ids, ...gap.right.ids]),
    focusIds: gap.right.ids.slice(0, 2),
    line: gap.line,
  };
};

/* ---------- R4: a short text and a ★ question ---------- */

const FAMILY: [string, string][] = [["爸爸", "Dad"], ["妈妈", "Mum"], ["哥哥", "my older brother"], ["姐姐", "my older sister"], ["弟弟", "my younger brother"], ["妹妹", "my younger sister"]];
const DAYS: [string, string][] = [["星期一", "Monday"], ["星期二", "Tuesday"], ["星期三", "Wednesday"], ["星期四", "Thursday"], ["星期五", "Friday"], ["星期六", "Saturday"], ["星期天", "Sunday"]];
const MORNING: [string, string][] = [["七", "seven"], ["八", "eight"], ["九", "nine"], ["十", "ten"]];
const AFTERNOON: [string, string][] = [["三", "three"], ["四", "four"], ["五", "five"], ["六", "six"]];

/** Fills a story. Only young family members for ages. */
function fill(rng: Rng, story: Bank4): Bank4 {
  const people = sample(rng, story.zh.includes("岁") ? FAMILY.slice(4) : FAMILY, 3);
  const day = Math.floor(rng() * 7);
  const slot: Record<string, [string, string]> = {
    prev: DAYS[(day + 6) % 7]!,
    day: DAYS[day]!,
    next: DAYS[(day + 1) % 7]!,
    t: pick(rng, MORNING),
    u: pick(rng, AFTERNOON),
  };
  ["A", "B", "C"].forEach((key, i) => (slot[key] = people[i] ?? FAMILY[3]!));
  const put = (text: string, side: 0 | 1) => text.replace(/\{(\w+)\}/g, (_, key: string) => slot[key]![side]);
  const sentence = (text: string) => put(text, 1).replace(/(^|[.!?] )([a-z])/g, (_, lead: string, ch: string) => lead + ch.toUpperCase());
  return { ...story, zh: put(story.zh, 0), q: put(story.q, 0), o: story.o.map((o) => put(o, 0)), en: sentence(story.en), qEn: sentence(story.qEn) };
}
type Bank4 = (typeof bank.stories)[number];

export const makeR4: Maker = (known, seed, options) => {
  const rng = seeded(`R4:${seed}`);
  const filled = bank.stories.flatMap((story, i) => {
    const base = `R4:s${i}`;
    // A few tries, because the first people or days drawn may not be taught yet.
    for (let n = 0; n < 24; n += 1) {
      const made = fill(seeded(`${base}:${seed}:${n}`), story);
      const lines = [made.zh, made.q, ...made.o].map(read);
      if (lines.every((line) => fits(known, line))) return [{ base, made }];
      if (!/\{/.test(story.zh)) break;
    }
    return [];
  });
  const story = choose(rng, filled, options);
  if (!story) return null;
  const line = read(`${story.made.zh} | ${story.made.en}`);
  const star = read(`${story.made.q} | ${story.made.qEn}`);
  const [right, ...wrong] = story.made.o.map(read) as [Line, Line, Line];
  const { all, answer } = deal(rng, right, wrong);
  const people = new Set([...bank.kinds.people!, ...bank.kinds.ask!]);
  return {
    id: `${story.base}:${seed}`,
    tag: "R4",
    prompt: line.zh,
    options: all.map((one) => one.zh) as QuizItem["options"],
    optionLines: all,
    answer,
    explanation: story.made.why,
    sourceWordIds: unique([...line.ids, ...star.ids]),
    focusIds: star.ids.filter((id) => !people.has(id)).slice(0, 2),
    line,
    star,
  };
};

export const MAKERS: Record<ErrorTag, Maker> = { L1: makeL1, L2: makeL2, R1: makeR1, R2: makeR2, R3: makeR3, R4: makeR4 };

/** `count` items with different bases. Fewer only when the learner has met too few words. */
export function makeMany(tag: ErrorTag, count: number, known: Known, seed: string, avoid: ReadonlySet<string> = new Set()): QuizItem[] {
  const out: QuizItem[] = [];
  const used = new Set(avoid);
  for (let n = 0; out.length < count && n < count * 14; n += 1) {
    const item = MAKERS[tag](known, `${seed}.${n}`, { avoid: used });
    if (!item) break;
    if (out.some((one) => baseOf(one.id) === baseOf(item.id) || one.prompt === item.prompt)) continue;
    // One question of a kind (one 星期几, one 几点) while there are other kinds to ask.
    if (n < count * 10 && out.some((one) => one.explanation === item.explanation)) continue;
    used.add(baseOf(item.id));
    out.push(item);
  }
  return out;
}

/** The same item again, from the error log. */
export function remake(id: string, seed?: string): QuizItem | null {
  const [tag, base, old] = id.split(":");
  const maker = MAKERS[tag as ErrorTag];
  return base && tag! in MAKERS ? maker(null, seed ?? old ?? "0", { only: `${tag}:${base}` }) : null;
}

/** Every line that is ever spoken in a listening item, for the voice script and its test. */
export function spokenLines(): { line: Line; role: "you" | "them" }[] {
  return [...SHOWN.map((row) => ({ line: row.line, role: "you" as const })), ...ASKED.map((row, i) => ({ line: row.ask, role: i % 2 ? ("them" as const) : ("you" as const) }))];
}

/** For the tests: every sentence in the bank. */
export const allLines = () => ({ shown: SHOWN, asked: ASKED, gaps: GAPS });
