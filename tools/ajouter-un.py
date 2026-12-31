"""Ajoute un « 1 » proportionnel (fonction OpenType pnum) aux polices Ergol DIN déjà construites.
Les compteurs gardent la chasse fixe; les grands nombres posés utilisent font-variant-numeric: proportional-nums.
Usage : python ajouter-un.py fonts/ergol-din-400.woff2 fonts/ergol-din-700.woff2   (fonttools et brotli)"""
import sys
from fontTools.ttLib import TTFont
from fontTools.pens.t2CharStringPen import T2CharStringPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen
from fontTools.feaLib.builder import addOpenTypeFeaturesFromString
for f in sys.argv[1:]:
    t = TTFont(f); un, zero = (t.getBestCmap()[ord(c)] for c in "10")
    if "un.prop" in t.getGlyphOrder(): print(f, "déjà fait"); continue
    gs = t.getGlyphSet(); b = BoundsPen(gs); gs[un].draw(b); x0, _, x1, _ = b.bounds; z = BoundsPen(gs); gs[zero].draw(z)
    marge = round(z.bounds[0]); large = round(x1 - x0 + 2 * marge)
    pen = T2CharStringPen(large, gs); gs[un].draw(TransformPen(pen, (1, 0, 0, 1, marge - x0, 0)))
    td = t["CFF "].cff.topDictIndex[0]; cs = td.CharStrings; vieux = cs[un]
    neuf = pen.getCharString(private=vieux.private, globalSubrs=vieux.globalSubrs)
    cs.charStringsIndex.append(neuf); cs.charStrings["un.prop"] = len(cs.charStringsIndex) - 1; td.charset.append("un.prop")
    if hasattr(td, "FDSelect"): td.FDSelect.append(0)
    t.setGlyphOrder(td.charset); t["hmtx"]["un.prop"] = (large, marge); t["maxp"].numGlyphs = len(td.charset)
    addOpenTypeFeaturesFromString(t, f"feature pnum {{ sub {un} by un.prop; }} pnum;", tables=["GSUB"])
    t.flavor = "woff2"; t.save(f); print(f, "chasse du 1 :", large, "au lieu de", t["hmtx"][un][0])
