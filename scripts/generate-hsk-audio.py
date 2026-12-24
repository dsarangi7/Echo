#!/usr/bin/env python3
"""Record the HSK 1 clips: words, example sentences, listening lines, patterns.

Voices, licences and setup are in scripts/echo_voices.py. Only the Mandarin voice is needed.

  VOICES=/path/to/folder python3 scripts/generate-hsk-audio.py          # only missing clips
  VOICES=/path/to/folder python3 scripts/generate-hsk-audio.py --all    # everything again

The list comes from src/hsk/clips.ts through scripts/hsk-clips.mjs, so a clip always matches the
line on screen. Clips land in public/audio/hsk/<id>.mp3. The app plays them at the exam's
beginner pace (HSK_PACE in src/components/hsk/bits.tsx). Files no line uses are removed.
"""

from __future__ import annotations

import json
import subprocess
import sys
from pathlib import Path

from echo_voices import Clip, record

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "public" / "audio" / "hsk"


def finished(text: str, py: str) -> tuple[str, str]:
    """A lone word needs a full stop, or the voice trails off before its last sound (电影 came out as 便用)."""
    # The reader takes "一。" for one long word, so 一 stays bare.
    return (text, py) if text[-1] in "。？！" or text == "一" else (f"{text}。", f"{py}.")


def main() -> None:
    rows = json.loads(subprocess.run(["node", str(ROOT / "scripts" / "hsk-clips.mjs")], cwd=ROOT, check=True, capture_output=True).stdout)
    want = [Clip("zh", *finished(row["text"], row["py"]), row["role"], OUT / f"{row['id']}.mp3") for row in rows]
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
