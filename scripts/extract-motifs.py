"""Extract the motif clusters from the Anaconda 2026 template layouts into SVGs.

Usage: python scripts/extract-motifs.py  (stdlib only; writes public/motifs/*.svg and *.json)
Rasters are PNGs and are embedded as data URIs so each SVG is self-contained.
"""

import base64
import json
import pathlib
import posixpath
import tempfile
import xml.etree.ElementTree as ET
import zipfile

ROOT = pathlib.Path(__file__).resolve().parent.parent
PPTX = ROOT / "docs/brand/Anaconda_Company_Template_2026.pptx"
OUT = ROOT / "public/motifs"
EMU = 4762.5  # EMU per px at 1920x1080
NS = {
    "a": "http://schemas.openxmlformats.org/drawingml/2006/main",
    "p": "http://schemas.openxmlformats.org/presentationml/2006/main",
    "r": "http://schemas.openxmlformats.org/officeDocument/2006/relationships",
}
A, P, R = (f"{{{NS[k]}}}" for k in ("a", "p", "r"))
IMAGES = {}
LAYOUTS = {"cover": 13, "section": 18, "closer": 24}
# Wordmark logo groups are slide chrome drawn from public/brand, not motif.
SKIP_NAMES = {"cover": {"Google Shape;400;p15"}, "closer": {"Google Shape;842;p26"}}


def px(v):
    return round(int(v) / EMU, 3)


def rels(z, part):
    d, f = posixpath.split(part)
    xml = ET.fromstring(z.read(f"{d}/_rels/{f}.rels"))
    return {r.get("Id"): posixpath.normpath(posixpath.join(d, r.get("Target"))) for r in xml}


def theme_colors(z):
    t = ET.fromstring(z.read("ppt/theme/theme1.xml"))
    out = {}
    for el in t.find(f".//{A}clrScheme"):
        c = el[0]
        out[el.tag.split("}")[1]] = c.get("val") or c.get("lastClr")
    return out


def color(el, theme):
    s = el.find(f"{A}srgbClr")
    if s is not None:
        return "#" + s.get("val").upper()
    s = el.find(f"{A}schemeClr")
    if s is not None:
        return "#" + theme[s.get("val")].upper()
    return None


def xfrm_transform(x, group):
    """SVG transform mapping child coords into parent coords."""
    off, ext = x.find(f"{A}off"), x.find(f"{A}ext")
    ox, oy, cx, cy = (int(off.get("x")), int(off.get("y")), int(ext.get("cx")), int(ext.get("cy")))
    t = []
    rot = int(x.get("rot", 0)) / 60000
    fh, fv = x.get("flipH") == "1", x.get("flipV") == "1"
    mx, my = ox + cx / 2, oy + cy / 2
    if rot or fh or fv:
        t.append(f"translate({mx} {my})")
        if rot:
            t.append(f"rotate({rot})")
        if fh or fv:
            t.append(f"scale({-1 if fh else 1} {-1 if fv else 1})")
        t.append(f"translate({-mx} {-my})")
    if group:
        co, ce = x.find(f"{A}chOff"), x.find(f"{A}chExt")
        sx = cx / int(ce.get("cx")) if int(ce.get("cx")) else 1
        sy = cy / int(ce.get("cy")) if int(ce.get("cy")) else 1
        t.append(f"translate({ox} {oy}) scale({sx:.6g} {sy:.6g}) translate({-int(co.get('x'))} {-int(co.get('y'))})")
    return " ".join(t), (ox, oy, cx, cy)


def path_d(path, ox, oy, cx, cy):
    w = int(path.get("w") or cx) or 1
    h = int(path.get("h") or cy) or 1
    sx, sy = cx / w, cy / h
    pt = lambda p: f"{ox + int(p.get('x')) * sx:.0f} {oy + int(p.get('y')) * sy:.0f}"
    d = []
    for c in path:
        tag = c.tag.split("}")[1]
        pts = [pt(p) for p in c.findall(f"{A}pt")]
        if tag == "moveTo":
            d.append("M" + pts[0])
        elif tag == "lnTo":
            d.append("L" + pts[0])
        elif tag == "cubicBezTo":
            d.append("C" + " ".join(pts))
        elif tag == "quadBezTo":
            d.append("Q" + " ".join(pts))
        elif tag == "close":
            d.append("Z")
        else:
            raise ValueError(f"unsupported path op {tag}")
    return "".join(d)


def walk(tree, z, lrels, theme, skip, out, report):
    for el in tree:
        tag = el.tag.split("}")[1]
        if tag not in ("sp", "grpSp", "pic"):
            continue
        name = el.find(f".//{P}cNvPr").get("name")
        if el.find(f".//{P}ph") is not None or name in skip:
            continue
        if tag == "sp" and el.find(f".//{A}t") is not None:
            continue  # fixed text (e.g. "Thank you."), recreated as live text
        if tag == "grpSp":
            x = el.find(f"{P}grpSpPr/{A}xfrm")
            tr, _ = xfrm_transform(x, True)
            out.append(f'<g transform="{tr}">')
            walk(el, z, lrels, theme, skip, out, report)
            out.append("</g>")
            continue
        sppr = el.find(f"{P}spPr")
        x = sppr.find(f"{A}xfrm")
        tr, (ox, oy, cx, cy) = xfrm_transform(x, False)
        open_g = f'<g transform="{tr}">' if tr else ""
        if tag == "pic":
            bf = el.find(f"{P}blipFill")
            target = lrels[bf.find(f"{A}blip").get(f"{R}embed")]
            data = z.read(target)
            if not target.lower().endswith(".png"):
                report.append(f"non-PNG raster {target} kept as-is")
            if target not in IMAGES:
                IMAGES[target] = (f"img{len(IMAGES)}", "data:image/png;base64," + base64.b64encode(data).decode())
            iid = IMAGES[target][0]
            sr = bf.find(f"{A}srcRect")
            l, t, r, b = (int(sr.get(k, 0)) / 1e5 if sr is not None else 0 for k in "ltrb")
            # srcRect crops the source; nested svg viewBox does the same in fractional units
            vb = f"{l} {t} {1 - l - r} {1 - t - b}"
            out.append(
                f'{open_g}<svg x="{ox}" y="{oy}" width="{cx}" height="{cy}" viewBox="{vb}" preserveAspectRatio="none">'
                f'<use href="#{iid}"/></svg>{"</g>" if open_g else ""}'
            )
            continue
        fill = sppr.find(f"{A}solidFill")
        if fill is None:
            continue
        col = color(fill, theme)
        cg = sppr.find(f"{A}custGeom")
        if cg is not None:
            d = "".join(path_d(p, ox, oy, cx, cy) for p in cg.find(f"{A}pathLst"))
            out.append(f'{open_g}<path fill="{col}" d="{d}"/>{"</g>" if open_g else ""}')
        else:
            prst = sppr.find(f"{A}prstGeom").get("prst")
            if prst != "rect":
                report.append(f"preset {prst} on {name} drawn as rect")
            out.append(f'{open_g}<rect fill="{col}" x="{ox}" y="{oy}" width="{cx}" height="{cy}"/>{"</g>" if open_g else ""}')


def background(root, theme):
    bg = root.find(f".//{P}bg/{P}bgPr")
    g = bg.find(f"{A}gradFill")
    if g is not None:
        stops = [{"offset": int(s.get("pos")) / 1e5, "color": color(s, theme)} for s in g.find(f"{A}gsLst")]
        # OOXML lin ang is clockwise from +x in 1/60000 deg
        return {"type": "linear", "angle": int(g.find(f"{A}lin").get("ang")) / 60000, "stops": stops}
    return {"type": "solid", "color": color(bg.find(f"{A}solidFill"), theme)}


def bg_svg(spec):
    if spec["type"] == "solid":
        return "", f'<rect width="1920" height="1080" fill="{spec["color"]}"/>'
    stops = "".join(f'<stop offset="{s["offset"]}" stop-color="{s["color"]}"/>' for s in spec["stops"])
    defs = f'<linearGradient id="bg" gradientUnits="userSpaceOnUse" x1="0" y1="540" x2="1920" y2="540" gradientTransform="rotate({spec["angle"]} 960 540)">{stops}</linearGradient>'
    return defs, '<rect width="1920" height="1080" fill="url(#bg)"/>'


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    z = zipfile.ZipFile(PPTX)
    theme = theme_colors(z)
    master = "ppt/slideMasters/slideMaster1.xml"
    mrels = rels(z, master)
    ids = [e.get(f"{R}id") for e in ET.fromstring(z.read(master)).find(f"{P}sldLayoutIdLst")]
    meta = {}
    for key, idx in LAYOUTS.items():
        part = mrels[ids[idx]]
        root = ET.fromstring(z.read(part))
        report = []
        body = []
        IMAGES.clear()
        walk(root.find(f".//{P}spTree"), z, rels(z, part), theme, SKIP_NAMES.get(key, set()), body, report)
        spec = background(root, theme)
        defs, bgrect = bg_svg(spec)
        imgs = "".join(
            f'<image id="{i}" width="1" height="1" preserveAspectRatio="none" href="{u}"/>' for i, u in IMAGES.values()
        )
        motif = (
            '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 1080" width="1920" height="1080">'
            f"<defs>{imgs}</defs>"
            f'<g transform="scale({1 / EMU:.8g})">{"".join(body)}</g></svg>\n'
        )
        (OUT / f"{key}.svg").write_text(motif)
        # Preview with background for visual checks; kept out of public/.
        (pathlib.Path(tempfile.gettempdir()) / f"motif-{key}.preview.svg").write_text(
            motif.replace("<defs>", f"<defs>{defs}", 1).replace("</defs>", f"</defs>{bgrect}", 1)
        )
        phs = {}
        for sp in root.iter(f"{P}sp"):
            ph = sp.find(f".//{P}ph")
            if ph is None:
                continue
            off, ext = sp.find(f".//{A}off"), sp.find(f".//{A}ext")
            phs[ph.get("type", "body") + str(ph.get("idx", 0))] = {
                "x": px(off.get("x")),
                "y": px(off.get("y")),
                "w": px(ext.get("cx")),
                "h": px(ext.get("cy")),
            }
        meta[key] = {"layout": idx, "part": part, "background": spec, "placeholders": phs, "notes": report}
    (OUT / "motifs.json").write_text(json.dumps(meta, indent=2) + "\n")
    print(json.dumps(meta, indent=2))


if __name__ == "__main__":
    main()
