"""Fabrique « Ergol DIN » à partir de D-DIN (Datto, OFL 1.1).
Usage : python build-font.py DOSSIER_D-DIN DOSSIER_SORTIE   (dépend de fonttools et brotli)
Changements : chiffres à chasse fixe, signe moins de la largeur d'un chiffre, sous-ensemble latin, nouveau nom
(« D-DIN » est un nom réservé par la licence)."""
import sys
from fontTools.ttLib import TTFont
from fontTools import subset
from fontTools.pens.t2CharStringPen import T2CharStringPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.boundsPen import BoundsPen

src, out = sys.argv[1], sys.argv[2]
for f, style, w in (("D-DIN.otf", "Regular", 400), ("D-DIN-Bold.otf", "Bold", 700)):
    t = TTFont(f"{src}/{f}")
    if "GPOS" in t: pass
    cmap, hm, gs = t.getBestCmap(), t["hmtx"], t.getGlyphSet()
    top = t["CFF "].cff.topDictIndex[0]
    cs = top.CharStrings
    adv = max(hm[cmap[ord(d)]][0] for d in "0123456789")
    def place(name, source, width, dy=0):
        bp = BoundsPen(gs); gs[source].draw(bp); x0, _, x1, _ = bp.bounds
        pen = T2CharStringPen(width, gs)
        gs[source].draw(TransformPen(pen, (1, 0, 0, 1, round((width - (x1 - x0)) / 2 - x0), dy)))
        old = cs[name] if name in cs.charStrings else cs[source]
        new = pen.getCharString(private=old.private, globalSubrs=old.globalSubrs)
        return name, new, width, round((width - (x1 - x0)) / 2)
    todo = [place(cmap[ord(d)], cmap[ord(d)], adv) for d in "0123456789"]
    if 0x2212 in cmap: todo.append(place(cmap[0x2212], cmap[0x2212], adv))
    todo.append(place(cmap[ord("+")], cmap[ord("+")], adv))
    if ord(":") in cmap: todo.append(place(cmap[ord(":")], cmap[ord(":")], 240, 60))
    for n, c, wd, lsb in todo:
        cs[n] = c; hm[n] = (wd, lsb)
    if 0x2212 not in cmap:
        for tb in t["cmap"].tables:
            if tb.isUnicode(): tb.cmap[0x2212] = cmap[0x2013]
    # le crénage des chiffres casserait la chasse fixe
    o = subset.Options(); o.flavor = "woff2"; o.layout_features = ["ccmp", "liga", "mark"]; o.name_IDs = ["*"]; o.notdef_outline = True
    s = subset.Subsetter(o)
    s.populate(unicodes=[*range(0x20, 0x7F), *range(0xA0, 0x180), 0x2013, 0x2018, 0x2019, 0x201C, 0x201D, 0x2026, 0x2212, 0x202F, 0x2009])
    s.subset(t)
    fam = "Ergol DIN"
    names = {1: fam, 2: style, 3: f"1.0;{fam} {style}", 4: f"{fam} {style}", 6: f"ErgolDIN-{style}", 16: fam, 17: style}
    for r in list(t["name"].names):
        if r.nameID in names: r.string = names[r.nameID]
        elif r.nameID in (18, 21, 22): t["name"].names.remove(r)
    cff = t["CFF "].cff; cff.fontNames[0] = f"ErgolDIN-{style}"
    td = cff.topDictIndex[0]; td.FullName = f"{fam} {style}"; td.FamilyName = fam
    t["OS/2"].usWeightClass = w
    t.flavor = "woff2"; t.save(f"{out}/ergol-din-{w}.woff2")
    print(style, "chasse", adv, "espace insécable fine", 0x202F in t.getBestCmap())
