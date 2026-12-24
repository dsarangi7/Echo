#!/usr/bin/env python3
"""Record the HSK 1 clips: words, example sentences, listening lines, patterns.

Voices, licences and setup are in scripts/echo_voices.py. Only the Mandarin voice is needed.

  VOICES=/path/to/folder python3 scripts/generate-hsk-audio.py          # only missing clips
  VOICES=/path/to/folder python3 scripts/generate-hsk-audio.py --all    # everything again

The list comes from src/hsk/clips.ts through scripts/hsk-clips.mjs, so a clip always matches the
line on screen. Clips land in public/audio/hsk/<id>.mp3. Sentences are spoken at the exam's beginner
pace, about 0.8 of the practice clips. Files no line uses are removed.
"""

from __future__ import annotations

import json
import subprocess
import sys
from pathlib import Path

from echo_voices import Clip, record

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "public" / "audio" / "hsk"


def main() -> None:
    rows = json.loads(subprocess.run(["node", str(ROOT / "scripts" / "hsk-clips.mjs")], cwd=ROOT, check=True, capture_output=True).stdout)
    want = [Clip("zh", row["text"], row["py"], row["role"], OUT / f"{row['id']}.mp3") for row in rows]
    files = {clip.mp3 for clip in want}
    if len(files) != len(want):
        raise SystemExit("Two lines share a clip id. Change one line.")
    for file in OUT.glob("*.mp3"):
        if file not in files:
            file.unlink()
    todo = [clip for clip in want if "--all" in sys.argv or not clip.mp3.exists()]
    record(todo)
    print(f"{len(todo)} clips recorded, {len(want)} in use")


if __name__ == "__main__":
    main()
