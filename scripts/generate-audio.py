#!/usr/bin/env python3
"""Record the Hear it clips, the cat's introduction and the "try again" voice.

The app commits the MP3s. Run this only when a sentence changes, for the lines that changed:
the committed clips are the clearest of several takes. Voices, licences and setup are in
scripts/echo_voices.py.

  VOICES=/path/to/folder python3 scripts/generate-audio.py zh/012 en/003 intro/zh
  VOICES=/path/to/folder python3 scripts/generate-audio.py --all
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

from echo_voices import Clip, record

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "src" / "data"
AUDIO = ROOT / "public" / "audio"

# Spoken after a line that did not match, in the learner's other language: src/speech/victory.ts.
ENCOURAGE = {
    "en": ("Good try! Let's try again.", None),
    "zh": ("没关系，我们再试一次。", "Méi guān xi, wǒ men zài shì yí cì."),
}


def clips() -> list[Clip]:
    out: list[Clip] = []
    intro = json.loads((DATA / "intro.json").read_text(encoding="utf-8"))
    for lang in ("en", "zh"):
        rows = json.loads((DATA / f"pack-{lang}.json").read_text(encoding="utf-8"))
        for index, row in enumerate(rows):
            out.append(Clip(lang, row[lang], row.get("py"), "you", AUDIO / lang / f"{index:03d}.mp3"))
        out.append(Clip(lang, intro[lang], intro["py"], "you", AUDIO / "intro" / f"{lang}.mp3"))
        out.append(Clip(lang, *ENCOURAGE[lang], "you", AUDIO / "encourage" / f"{lang}.mp3"))
    return out


def main() -> None:
    wanted = set(sys.argv[1:])
    if not wanted:
        raise SystemExit(__doc__)
    todo = [c for c in clips() if "--all" in wanted or f"{c.mp3.parent.name}/{c.mp3.stem}" in wanted]
    record(todo)
    print(f"{len(todo)} clips recorded")


if __name__ == "__main__":
    main()
