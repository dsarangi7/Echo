#!/usr/bin/env python3
"""Record the clips for the coach (role-plays, study courses), twin sounds and the word bank.

Voices, licences and setup are in scripts/echo_voices.py.

  VOICES=/path/to/folder python3 scripts/generate-coach-audio.py          # only missing clips
  VOICES=/path/to/folder python3 scripts/generate-coach-audio.py --all    # everything again

Clips land in public/audio/coach/{en,zh}/<id>.mp3, where <id> is the FNV-1a hash
of the text (src/coach/content.ts uses the same hash). Files no line uses are removed.
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

from echo_voices import Clip, record

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "src" / "data"
OUT = ROOT / "public" / "audio" / "coach"

# The coach speaks the learner's other language: see COACH_SAY in src/coach/content.ts.
COACH_LINES = {
    "en": [("Hi! Listen first, then say it with me.", None), ("Great work today. See you tomorrow!", None)],
    "zh": [
        ("我们开始吧。先听，再跟我说。", "Wǒ men kāi shǐ ba. Xiān tīng, zài gēn wǒ shuō."),
        ("今天练得很好，明天见！", "Jīn tiān liàn de hěn hǎo, míng tiān jiàn!"),
    ],
}


def clip_id(text: str) -> str:
    value = 0x811C9DC5
    for byte in text.encode("utf-8"):
        value = ((value ^ byte) * 0x01000193) & 0xFFFFFFFF
    return f"{value:08x}"


def load(name: str):
    return json.loads((DATA / f"{name}.json").read_text(encoding="utf-8"))


def clips() -> list[Clip]:
    want: dict[tuple[str, str], Clip] = {}

    def add(lang: str, text: str, py: str | None, role: str) -> None:
        clip = Clip(lang, text, py, role, OUT / lang / f"{clip_id(text)}.mp3")
        if want.setdefault((lang, text), clip) != clip:
            raise SystemExit(f"One line has two voices or two readings: {text}")

    for scene in load("coach-scenes"):
        for turn in scene["turns"]:
            add(scene["lang"], turn[scene["lang"]], turn.get("py"), "them" if turn["who"] == "them" else "you")
    for course in load("coach-courses"):
        for line in course["lines"]:
            add(course["lang"], line[course["lang"]], line.get("py"), "you")
    for pair in load("twin-sounds"):
        for side in (pair["a"], pair["b"]):
            add(pair["lang"], side["text"], side.get("py"), "word")
    # The word bank. A topic marked `only` is played in that language alone.
    for topic in load("word-topics"):
        for en, zh, py in topic["words"]:
            for lang, text, reading in (("en", en, None), ("zh", zh, py)):
                if topic.get("only", lang) == lang and (lang, text) not in want:
                    add(lang, text, reading, "word")
    for lang, lines in COACH_LINES.items():
        for text, py in lines:
            add(lang, text, py, "you")
    return list(want.values())


def main() -> None:
    want = clips()
    files = {clip.mp3 for clip in want}
    if len(files) != len(want):
        raise SystemExit("Two lines share a clip id. Change one line.")
    for file in OUT.glob("*/*.mp3"):
        if file not in files:
            file.unlink()
    todo = [clip for clip in want if "--all" in sys.argv or not clip.mp3.exists()]
    record(todo)
    print(f"{len(todo)} clips recorded, {len(want)} in use")


if __name__ == "__main__":
    main()
