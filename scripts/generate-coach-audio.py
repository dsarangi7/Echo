#!/usr/bin/env python3
"""Record the clips for the coach (role-plays, study courses) and twin sounds.

These lines can sit behind Echo Plus, so every voice here is trained on data
that allows commercial use:

  en_US-kristin-medium   learner lines, US English, female   LibriVox, public domain
  en_US-norman-medium    the other person, US English, male  LibriVox, public domain
  zh_CN-chaowen-medium   Mandarin                            OHF voice-datasets, CC0
                         (the other person is the same voice, shifted in pitch)

Voices: https://huggingface.co/rhasspy/piper-voices (each has a MODEL_CARD).

  pip install piper-tts numpy unicode_rbnf g2pW sentence_stream
  VOICES=/path/to/onnx python3 scripts/generate-coach-audio.py          # only missing clips
  VOICES=/path/to/onnx python3 scripts/generate-coach-audio.py --all    # everything again

Clips land in public/audio/coach/{en,zh}/<id>.mp3, where <id> is the FNV-1a hash
of the text (src/coach/clips.ts uses the same hash). Files no line uses are removed.
"""

from __future__ import annotations

import json
import os
import subprocess
import sys
import wave
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from tempfile import TemporaryDirectory

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "src" / "data"
OUT = ROOT / "public" / "audio" / "coach"

# The coach speaks the learner's other language: see src/coach/clips.ts.
COACH_LINES = {
    "en": ["Hi! Listen first, then say it with me.", "Great work today. See you tomorrow!"],
    "zh": ["我们开始吧。先听，再跟我说。", "今天练得很好，明天见！"],
}


def clip_id(text: str) -> str:
    value = 0x811C9DC5
    for byte in text.encode("utf-8"):
        value = ((value ^ byte) * 0x01000193) & 0xFFFFFFFF
    return f"{value:08x}"


def load(name: str):
    return json.loads((DATA / f"{name}.json").read_text(encoding="utf-8"))


def jobs() -> dict[tuple[str, str], str]:
    """(lang, text) -> voice role."""
    want: dict[tuple[str, str], str] = {}

    def add(lang: str, text: str, role: str) -> None:
        if want.setdefault((lang, text), role) != role:
            raise SystemExit(f"One line has two voices: {text}")

    for scene in load("coach-scenes"):
        for turn in scene["turns"]:
            add(scene["lang"], turn[scene["lang"]], "them" if turn["who"] == "them" else "you")
    for course in load("coach-courses"):
        for line in course["lines"]:
            add(course["lang"], line[course["lang"]], "you")
    for pair in load("twin-sounds"):
        for side in (pair["a"], pair["b"]):
            add(pair["lang"], side["text"], "word")
    for lang, lines in COACH_LINES.items():
        for text in lines:
            add(lang, text, "you")
    return want


MODEL = {
    ("en", "you"): "en_US-kristin-medium",
    ("en", "word"): "en_US-kristin-medium",
    ("en", "them"): "en_US-norman-medium",
    ("zh", "you"): "zh_CN-chaowen-medium",
    ("zh", "word"): "zh_CN-chaowen-medium",
    ("zh", "them"): "zh_CN-chaowen-medium",
}
LENGTH = {"you": 1.1, "them": 1.02, "word": 1.15}


def encode(wav: Path, mp3: Path, lang: str, role: str) -> None:
    chain = ["silenceremove=start_periods=1:start_threshold=-48dB:start_silence=0.06"]
    if lang == "zh" and role == "them":
        chain.append("asetrate=22050*0.86,aresample=22050,atempo=1.13")
    chain.append("loudnorm=I=-17:TP=-1.5:LRA=11")
    chain.append("apad=pad_dur=0.12")
    subprocess.run(
        ["ffmpeg", "-y", "-loglevel", "error", "-i", str(wav), "-af", ",".join(chain),
         "-ac", "1", "-ar", "22050", "-b:a", "40k", str(mp3)],
        check=True,
    )


def main() -> None:
    from piper import PiperVoice, SynthesisConfig

    voices = Path(os.environ.get("VOICES", ".")).resolve()
    os.chdir(voices)  # The Mandarin voice downloads its g2pW model into the current folder.
    want = jobs()
    names = {(lang, clip_id(text)) for lang, text in want}
    if len(names) != len(want):
        raise SystemExit("Two lines share a clip id. Change one line.")
    for lang in ("en", "zh"):
        folder = OUT / lang
        folder.mkdir(parents=True, exist_ok=True)
        for file in folder.glob("*.mp3"):
            if (lang, file.stem) not in names:
                file.unlink()

    todo = [
        (lang, text, role)
        for (lang, text), role in want.items()
        if "--all" in sys.argv or not (OUT / lang / f"{clip_id(text)}.mp3").exists()
    ]
    loaded: dict[str, PiperVoice] = {}
    with TemporaryDirectory() as tmp, ThreadPoolExecutor(4) as pool:
        pending = []
        for lang, text, role in todo:
            name = MODEL[(lang, role)]
            voice = loaded.setdefault(name, None) or PiperVoice.load(voices / f"{name}.onnx")
            loaded[name] = voice
            wav = Path(tmp) / f"{lang}-{clip_id(text)}.wav"
            with wave.open(str(wav), "wb") as out:
                voice.synthesize_wav(text, out, SynthesisConfig(length_scale=LENGTH[role]))
            pending.append(pool.submit(encode, wav, OUT / lang / f"{clip_id(text)}.mp3", lang, role))
        for job in pending:
            job.result()
    print(f"{len(todo)} clips recorded, {len(want)} in use")


if __name__ == "__main__":
    main()
