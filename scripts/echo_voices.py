"""The voices behind every clip in the app. Used by generate-audio.py, generate-coach-audio.py and generate-hsk-audio.py.

Every voice here may be used in a paid app:

  English, Piper (https://huggingface.co/rhasspy/piper-voices, each has a MODEL_CARD)
    en_US-kristin-medium   learner lines, female       LibriVox, public domain
    en_US-norman-medium    the other person, male      LibriVox, public domain
  Mandarin, Kokoro v1.1-zh (https://huggingface.co/hexgrad/Kokoro-82M-v1.1-zh), Apache 2.0.
  Its Chinese recordings were "freely and permissively granted" by LongMaoData.
    zf_003                 learner lines, female
    zm_063                 the other person, male

Setup (Python 3.12: misaki has no Mandarin front end for 3.13 yet). The voices stay outside the repo, together in one folder:

  pip install piper-tts onnxruntime numpy misaki jieba pypinyin pypinyin-dict addict regex
  en_US-*.onnx and en_US-*.onnx.json   from the Piper page above
  kokoro-multi-lang-v1_1/              https://github.com/k2-fsa/sherpa-onnx/releases/tag/tts-models

  VOICES=/path/to/folder python3 scripts/generate-audio.py
  VOICES=/path/to/folder python3 scripts/generate-coach-audio.py

Mandarin is read from the pinyin on the card, never guessed from the characters, so a
learner always hears what the card shows. The only change is the one every speaker makes:
two third tones in a row (可以) are said second + third.
"""

from __future__ import annotations

import logging
import os
import re
import subprocess
import unicodedata
import warnings
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from typing import NamedTuple, Optional

import numpy as np

SPEAKER = {
    ("en", "you"): "en_US-kristin-medium",
    ("en", "word"): "en_US-kristin-medium",
    ("en", "them"): "en_US-norman-medium",
    ("zh", "you"): "zf_003",
    ("zh", "word"): "zf_003",
    ("zh", "them"): "zm_063",
    ("zh", "slow-you"): "zf_003",
    ("zh", "slow-them"): "zm_063",
}
# English: bigger is slower. Mandarin: bigger is faster.
LENGTH = {"you": 1.1, "them": 1.02, "word": 1.15}
# "slow" lines are for HSK 1. Recorded slower than this, single words blur (今天星期三), so the app slows them on playback.
SPEED = {"you": 1.2, "them": 1.1, "word": 1.1, "slow-you": 1.12, "slow-them": 1.05}

SYLLABLE = re.compile(r"[^\W\d_]+")
STOPS = str.maketrans("，、：；。？！", ",,:;.?!")


class Clip(NamedTuple):
    lang: str
    text: str
    py: Optional[str]
    role: str
    mp3: Path


def folder() -> Path:
    return Path(os.environ.get("VOICES", ".")).resolve()


class English:
    rate = 22050

    def __init__(self) -> None:
        self.loaded: dict = {}

    def say(self, clip: Clip) -> np.ndarray:
        from piper import PiperVoice, SynthesisConfig

        name = SPEAKER[("en", clip.role)]
        if name not in self.loaded:
            self.loaded[name] = PiperVoice.load(folder() / f"{name}.onnx")
        voice = self.loaded[name]
        config = SynthesisConfig(length_scale=LENGTH[clip.role])
        if clip.role == "word" and not re.search(r"[.!?]", clip.text):
            # Each take is a little different. Stop at the first with a clear pause, or keep the clearest.
            best: tuple[float, Optional[np.ndarray]] = (0.0, None)
            for take in range(30):
                lead, spoken = (("The next word is,", 0.8), ("Ready?", 0.35), ("Listen;", 0.45))[take % 3]
                sounds = [sound for part in voice.phonemize(f"{lead} {clip.text}.") for sound in part]
                pause, word = after_pause(voice.phoneme_ids_to_audio(voice.phonemes_to_ids(sounds), config), self.rate, spoken)
                best = max(best, (pause, word), key=lambda pair: pair[0])
                if pause >= PAUSE:
                    break
            if best[1] is not None:
                return best[1]
        # Piper garbles a one-word sentence such as "Yes." at the start. Read it on into the next one.
        text = re.sub(r"^(\w+)[.!] (?=\w)", r"\1, ", clip.text)
        return np.concatenate([chunk.audio_float_array for chunk in voice.synthesize(text, config)])


class Mandarin:
    rate = 24000

    def __init__(self) -> None:
        self.session = None
        with warnings.catch_warnings():
            warnings.simplefilter("ignore")
            import jieba
            from misaki.zh_frontend import ZHFrontend
        jieba.setLogLevel(logging.ERROR)
        self.front = ZHFrontend(unk="#")
        # The card already shows neutral tones and the changes of 一 and 不.
        sandhi = self.front.tone_modifier
        sandhi.modified_tone = lambda word, _pos, finals: sandhi._three_sandhi(word, finals)

    def sounds(self, text: str, py: str) -> str:
        """The card's pinyin in Kokoro's own alphabet."""
        from pypinyin.contrib.tone_convert import to_finals_tone3, to_initials

        left: list[str] = []
        for syllable in SYLLABLE.findall(unicodedata.normalize("NFC", py).lower()):
            # The card writes 这儿 as one syllable, zhèr, for its two characters.
            joined = syllable[-1] == "r" and unicodedata.normalize("NFD", syllable)[0] != "e"
            left += [syllable[:-1], "er"] if joined else [syllable]

        def read(word: str) -> tuple[list[str], list[str]]:
            initials, finals = [], []
            for _ in word:
                if not left:
                    raise SystemExit(f"Too little pinyin: {text} / {py}")
                syllable = left.pop(0)
                initial = to_initials(syllable, strict=True)
                final = to_finals_tone3(syllable, strict=True, neutral_tone_with_five=True)
                if re.match(r"i\d", final) and initial in ("z", "c", "s"):
                    final = "i" + final
                elif re.match(r"i\d", final) and initial in ("zh", "ch", "sh", "r"):
                    final = "ii" + final
                initials.append(initial)
                finals.append(final)
            return initials, finals

        self.front._get_initials_finals = read
        out, _ = self.front(text.translate(STOPS))
        if left:
            raise SystemExit(f"Too much pinyin: {text} / {py}")
        if "#" in out:
            raise SystemExit(f"The voice cannot read this: {text} / {py}")
        return out

    def load(self) -> None:
        import onnxruntime

        home = folder() / "kokoro-multi-lang-v1_1"
        self.session = onnxruntime.InferenceSession(str(home / "model.onnx"))
        meta = self.session.get_modelmeta().custom_metadata_map
        self.ids = {k: int(v) for k, v in (pair.split("->") for pair in meta["speaker2id"].split(","))}
        shape = (len(self.ids), *(int(n) for n in meta["style_dim"].split(",")))
        self.styles = np.fromfile(home / "voices.bin", np.float32).reshape(shape)
        rows = (home / "tokens.txt").read_text(encoding="utf-8").split("\n")
        self.tokens = {row.rsplit(" ", 1)[0]: int(row.rsplit(" ", 1)[1]) for row in rows if row}

    def say(self, clip: Clip) -> np.ndarray:
        if not clip.py:
            raise SystemExit(f"No pinyin for {clip.text}")
        if self.session is None:
            self.load()
        if clip.role == "word" and not re.search(r"[。？！]", clip.text):
            lead = self.sounds("请听下一个词。", "Qǐng tīng xià yí gè cí.")
            # The reader takes "一。" for one long word and wants a second reading.
            ending = self.sounds("一", clip.py) + "." if clip.text == "一" else self.sounds(f"{clip.text}。", f"{clip.py}.")
            takes = [after_pause(self.speak(lead + join + ending, clip.role), self.rate, 1.4) for join in (". ", " … ")]
            pause, word = max(takes, key=lambda pair: pair[0])
            if word is not None:
                return word
        return self.speak(self.sounds(clip.text, clip.py), clip.role)

    def speak(self, sounds: str, role: str) -> np.ndarray:
        tokens = [self.tokens[sound] for sound in sounds]
        audio = self.session.run(None, {
            "tokens": np.array([[0, *tokens, 0]], np.int64),
            "style": self.styles[self.ids[SPEAKER[("zh", role)]]][len(tokens)],
            "speed": np.array([SPEED[role]], np.float32),
        })
        return audio[0]


PAUSE = 0.13


def after_pause(audio: np.ndarray, rate: int, lead: float) -> tuple[float, Optional[np.ndarray]]:
    """The longest pause that starts later than `lead` seconds, and the part after it.

    Both voices mumble a word that stands alone. Said after a short lead-in it is clear, so a
    word is recorded with a lead-in, and the lead-in is cut off here.
    """
    size = rate // 100
    frames = audio[: len(audio) // size * size].reshape(-1, size)
    level = np.sqrt((frames**2).mean(axis=1))
    quiet = level < 0.03 * level.max()
    loud = np.flatnonzero(~quiet)
    length, end, start = 0, 0, None
    for at in range(max(loud[0], round(lead * 100)), loud[-1] + 1):
        if quiet[at]:
            start = at if start is None else start
        elif start is not None:
            # "Truck" has a short silence of its own, before the k. The whole word must follow.
            if at - start > length and int((~quiet[at:]).sum()) >= 20:
                length, end = at - start, at
            start = None
    if length < 4:
        return 0.0, None
    # Keep a little of the quiet, where a soft p or t begins.
    return length / 100, audio[(end - 4) * size :]


def trim(audio: np.ndarray, rate: int, lead: float = 0.15, tail: float = 0.35) -> np.ndarray:
    """Even out the quiet around a line. A tight cut at the start eats soft sounds like p, t and c."""
    size = rate // 100
    frames = audio[: len(audio) // size * size].reshape(-1, size)
    level = np.sqrt((frames**2).mean(axis=1))
    loud = np.flatnonzero(level > 0.01 * level.max())
    start, end = loud[0] * size - int(lead * rate), (loud[-1] + 1) * size + int(tail * rate)
    return np.pad(audio, (max(0, -start), max(0, end - len(audio))))[max(0, start) : end + max(0, -start)]


def encode(audio: np.ndarray, rate: int, mp3: Path) -> None:
    mp3.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run(
        ["ffmpeg", "-y", "-loglevel", "error", "-f", "f32le", "-ar", str(rate), "-ac", "1", "-i", "-",
         "-af", "loudnorm=I=-17:TP=-1.5:LRA=11", "-ar", str(rate), "-b:a", "40k", str(mp3)],
        input=trim(audio, rate).astype(np.float32).tobytes(),
        check=True,
    )


def record(clips: list[Clip]) -> None:
    voices: dict = {}
    with ThreadPoolExecutor(4) as pool:
        pending = []
        for clip in clips:
            if clip.lang not in voices:
                voices[clip.lang] = English() if clip.lang == "en" else Mandarin()
            voice = voices[clip.lang]
            pending.append(pool.submit(encode, voice.say(clip), voice.rate, clip.mp3))
        for job in pending:
            job.result()
