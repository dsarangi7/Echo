"""
Fraunces for pinyin.

The Fraunces files on npm have three problems for pinyin:
  - ǎ ǐ ǒ ǔ (third tone) and ǖ ǘ ǜ are missing, so the browser swaps in another font.
  - ǚ is drawn with the flat first-tone bar.
  - The basic-Latin file claims the loose accents (U+0304 ...). Chromium then builds
    "ā" from "a" + a loose bar and draws the bar over the next letter.
The third one is fixed by the unicode-range in scripts/build-fonts.mjs. This script
fixes the first two, using the font's own accents, at every weight.

    pip install fonttools brotli
    python3 scripts/build-pinyin-font.py      # then: npm run fonts

Fraunces is under the SIL Open Font License 1.1, which allows modified copies.
"""
from copy import deepcopy
from pathlib import Path

from fontTools.pens.boundsPen import BoundsPen
from fontTools.ttLib import TTFont
from fontTools.ttLib.tables.TupleVariation import TupleVariation
from fontTools.varLib.instancer import instantiateVariableFont

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "node_modules/@fontsource-variable/fraunces/files/fraunces-latin-ext-wght-normal.woff2"
OUT = ROOT / "scripts/fonts/fraunces-latin-ext-pinyin.woff2"

font = TTFont(SRC)
cmap = font.getBestCmap()
axis = font["fvar"].axes[0]
assert (axis.axisTag, axis.minValue, axis.defaultValue) == ("wght", 100, 900), "Fraunces changed. Check the masters."

heavy = TTFont(SRC)
light = instantiateVariableFont(TTFont(SRC), {"wght": 100})


def box(master, name):
    pen = BoundsPen(master.getGlyphSet())
    master.getGlyphSet()[name].draw(pen)
    return pen.bounds


def middle(master, name):
    x0, _, x1, _ = box(master, name)
    return (x0 + x1) / 2


def low(master, name):
    return box(master, name)[1]


def offsets(master, model, old_mark, new_mark, lean):
    """Where new_mark goes so that it sits exactly where old_mark sat in `model`."""
    part = [c for c in master["glyf"][model].components if c.glyphName == old_mark][-1]
    dx = part.x + middle(master, old_mark) - middle(master, new_mark) + lean
    dy = part.y + low(master, old_mark) - low(master, new_mark)
    return round(dx), round(dy)


def compose(char, model, old_mark, new_mark, lean=0):
    glyf, gvar, hmtx = font["glyf"], font["gvar"], font["hmtx"]
    name = f"uni{ord(char):04X}"
    glyph = deepcopy(glyf[model])
    index = max(i for i, c in enumerate(glyph.components) if c.glyphName == old_mark)
    raise_mark = index > 1  # On ü the tone mark sits above the dots.
    hx, hy = offsets(heavy, model, old_mark, new_mark, lean)
    lx, ly = offsets(light, model, old_mark, new_mark, lean)
    part = glyph.components[index]
    if not raise_mark:
        hy = ly = part.y
    part.glyphName, part.x, part.y = new_mark, hx, hy
    old = gvar.variations[model][0]
    coords = list(old.coordinates)
    coords[index] = (lx - hx, ly - hy)
    order = font.getGlyphOrder()
    if name not in order:
        font.setGlyphOrder(order + [name])
    glyf.glyphs[name] = glyph
    gvar.variations[name] = [TupleVariation(dict(old.axes), coords)]
    hmtx.metrics[name] = hmtx.metrics[model]
    glyph.recalcBounds(glyf)
    for table in font["cmap"].tables:
        if table.isUnicode():
            table.cmap[ord(char)] = name


for char, model in zip("ǎǐǒǔ", "āīōū"):
    compose(char, cmap[ord(model)], "macroncmb", "caroncmb")
for char, model in zip("ǍǏǑǓ", "ĀĪŌŪ"):
    compose(char, cmap[ord(model)], "macron.cap", "caron.cap")
ue = "udieresiscaron"  # ü with a bar above the dots, whatever its name says.
assert [c.glyphName for c in font["glyf"][ue].components] == ["u", "dieresiscmb", "macroncmb"], "ǚ was fixed upstream. Simplify this."
compose("ǖ", ue, "macroncmb", "macroncmb")
compose("ǘ", ue, "macroncmb", "acutecmb", 40)
compose("ǚ", ue, "macroncmb", "caroncmb")
compose("ǜ", ue, "macroncmb", "gravecmb", -40)

# Advance widths now come from gvar, which knows the new glyphs.
del font["HVAR"]
font.flavor = "woff2"
OUT.parent.mkdir(parents=True, exist_ok=True)
font.save(OUT)
print(f"{OUT.relative_to(ROOT)}: {OUT.stat().st_size / 1024:.0f} KB")
