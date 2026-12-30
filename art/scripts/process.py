"""Turn raw renders into web assets and typed manifests, one per court.

Surface maps, guides and the moon do not depend on the court: they are taken from
the Crimson renders and shipped once, in `shared`.

Frames: keep corner + one tile from mid-rail + corner, check that the vine meets
itself at every join, then export 1x/2x/3x AVIF. usage: python3 process.py
"""
import hashlib
import json
import os
from concurrent.futures import ProcessPoolExecutor

import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
RAW = os.path.join(HERE, "..", "out")
WEB = os.path.join(HERE, "..", "..", "public", "art")
SRC = os.path.join(HERE, "..", "..", "src", "design", "art")
# court: the medallion on its card in Settings
COURTS = {"crimson": "sun", "amethyst": "moon", "obsidian": "crown"}
LIMIT = 4 * 1024 * 1024  # most art one device may ever fetch for one court, shared pieces included


EASE = {"obsidian": 5}  # bright gold and marble compress badly: a little less quality keeps the court within the limit


def out(court, f=""):
    """Where a court's renders lie. Crimson came first and keeps the folder itself."""
    return os.path.join(RAW, "" if court in ("crimson", "shared") else court, f)

# name: render, its size in units (corner w, corner h, tile, rail centre, corner radius, half rail width),
# CSS px per unit, and how far the foliage may grow past the box
SCULPT = {
    "L": (2.00, 2.00, 0.48, 0.70, 0.0, 0.085),
    "S": (0.84, 0.54, 0.24, 0.19, 0.33, 0.042),
    "B": (0.58, 0.37, 0.16, 0.13, 0.22, 0.026),
}
FRAMES = {"m": ("L", 50, 22), "s": ("S", 100, 12), "b": ("B", 100, 8)}
# name: render, its size in units, CSS px per unit; the rail runs 0.85 units below a crest's outer edge
CRESTS = {"m": ("", 3.4, 50), "s": ("-s", 2.0, 27), "b": ("-s", 2.0, 21)}


def premul_resize(im, size):
    a = np.asarray(im.convert("RGBA")).astype(np.float32) / 255
    a[..., :3] *= a[..., 3:]
    ch = [np.asarray(Image.fromarray(a[..., i]).resize(size, Image.LANCZOS)) for i in range(4)]
    o = np.clip(np.stack(ch, -1), 0, 1)
    o[..., :3] = np.where(o[..., 3:] > 1e-4, o[..., :3] / np.maximum(o[..., 3:], 1e-4), 0)
    return Image.fromarray((np.clip(o, 0, 1) * 255 + 0.5).astype(np.uint8), "RGBA")


def export(im, home, name, css, scales=(1, 2, 3), quality=72):
    entry = {"w": css[0], "h": css[1], "src": {}}
    for s in scales:
        size = (round(css[0] * s), round(css[1] * s))
        if size[0] > im.width * 1.01:
            continue
        r = premul_resize(im, size)
        for ext, opt in (("avif", dict(quality=quality, speed=4)),):
            tmp = os.path.join(WEB, home, f"{name}@{s}x.tmp.{ext}")
            r.save(tmp, **opt)
            h = hashlib.sha1(open(tmp, "rb").read()).hexdigest()[:8]
            f = f"{name}@{s}x.{h}.{ext}"
            os.replace(tmp, os.path.join(WEB, home, f))
            entry["src"][f"{ext}{s}"] = f"/art/{home}/{f}"
            entry.setdefault("bytes", {})[f"{ext}{s}"] = os.path.getsize(os.path.join(WEB, home, f))
    return entry


def sheet(court, which):
    """The render, cut down to corner + one tile + corner each way, and the tile alone."""
    cx, cy, t, e, _, w = SCULPT[which]
    im = Image.open(out(court, f"frame-{which}.png")).convert("RGBA")
    a = np.asarray(im)
    k = im.width / (2 * cx + 3 * t)
    px = lambda v: round(v * k)
    keep = lambda c, n: np.r_[0:px(c), px(c + t):px(c + t) + px(t), n - px(c):n]
    return a, k, keep(cx, a.shape[1]), keep(cy, a.shape[0])


def step(a, c, t, k, e, w):
    """How far each join differs from the slice that sat there in the unbroken render (mean, over the rail)."""
    band = slice(round((e - w) * k), round((e + w) * k))
    b = max(2, round(0.012 * k))
    n = a.shape[1]
    p = lambda v: round(v * k)
    cut = lambda x: a[band, x:x + b, :3].astype(float).mean((1, 2))
    at, end = p(c + t), p(c + t) + p(t)
    pairs = ((p(c) - b, at - b), (end - b, at - b), (at, end), (n - p(c), end))
    return max(np.abs(cut(x) - cut(y)).mean() for x, y in pairs)


def frame(court, which, css, grow):
    cx, cy, t, e, r, w = SCULPT[which]
    a, k, ix, iy = sheet(court, which)
    seam = max(step(a, cx, t, k, e, w), step(a.transpose(1, 0, 2), cy, t, k, e, w))
    im = Image.fromarray(a[np.ix_(iy, ix)])
    name = next(n for n, v in FRAMES.items() if v == (which, css, grow))
    entry = export(im, court, f"frame-{name}", (round((2 * cx + t) * css), round((2 * cy + t) * css)))
    entry.update(cx=cx * css, cy=cy * css, tile=t * css, rail=e * css, radius=r * css, out=grow, seam=round(float(seam), 2))
    print(f"{court} frame {name}: brightest step at a join {seam:.2f}/255")
    return entry


def band(court, vertical):
    """One repeat of the vine rail, for edges that have no corners."""
    cx, _, t, e, _, w = SCULPT["L"]
    a, k, _, _ = sheet(court, "L")
    p = lambda v: round(v * k)
    rows, cols = slice(p(e - 0.12), p(e + 0.12)), slice(p(cx + t), p(cx + t) + p(t))
    im = Image.fromarray(a[cols, rows] if vertical else a[rows, cols])
    return export(im, court, "band-v" if vertical else "band", (12, 24) if vertical else (24, 12))


def picture(home, f, name, css, quality, scales=(1, 2, 3)):
    return export(Image.open(out(home, f)).convert("RGBA"), home, name, css, scales, quality - EASE.get(home, 0))


# name prefix: css size, quality, scales
FAMILIES = {
    "medallion": ((112, 112), 70, (1, 2, 3)), "sigil": ((150, 150), 70, (1, 2, 3)), "rose": ((420, 420), 66, (1, 2)),
    "seal": ((96, 96), 72, (1, 2, 3)), "socket": ((72, 72), 72, (1, 2, 3)), "flask": ((180, 240), 70, (1, 2, 3)),
    "brand-emblem": ((240, 268), 70, (1, 2, 3)), "brand-seal": ((140, 140), 70, (1, 2, 3)),
    "candle": ((54, 126), 70, (1, 2, 3)), "moon": ((200, 200), 66, (1, 2, 3)),
    "scene-wide": ((1157, 650), 48, (1, 2)), "scene-tall": ((420, 750), 48, (1, 2)),
}
CACHE = os.path.join(RAW, "processed.json")


def stamp(fn, args):
    """Changes when the render, its settings or this script change."""
    f = f"frame-{args[1]}.png" if fn is frame else "frame-L.png" if fn is band else args[1]
    h = hashlib.sha1(repr(args).encode())
    for path in (out(args[0], f), __file__):
        h.update(open(path, "rb").read())
    return h.hexdigest()


def jobs_for(court):
    jobs = [(court, f"frame-{k}", frame, (court, *v)) for k, v in FRAMES.items()] + [(court, "band", band, (court, False)), (court, "band-v", band, (court, True))]
    jobs += [(court, f"crest-{k}-{side}", picture, (court, f"frame-crest{s}-{side}.png", f"crest-{k}-{side}", (round(w * u), round(1.3 * u)), 72))
             for k, (s, w, u) in CRESTS.items() for side in ("top", "bottom")]
    for f in sorted(os.listdir(out(court))):
        family = next((k for k in FAMILIES if f.startswith(k)), None)
        if not family or not f.endswith(".png"):
            continue
        name = f[:-4].replace(".n", "-normal")
        css, quality, scales = FAMILIES[family]
        home = court
        if "normal" in name:  # only ever drawn as a texture
            quality, scales = 70, tuple(x for x in scales if x < 3)
        if "guide" in name:
            quality, scales = 62, (1,)
        if "normal" in name or "guide" in name or name == "moon":
            if court != "crimson":
                continue
            home = "shared"
        jobs.append((home, name, picture, (home, f, name, css, quality, scales)))
    return jobs


def lean(e):
    return {k: v for k, v in e.items() if k not in ("bytes", "seam")}


def manifest(home, body):
    with open(os.path.join(SRC, f"{home}.gen.ts"), "w") as o:
        o.write("// Generated by art/scripts/process.py. Do not edit.\n" + body)


def main():
    homes = ("shared", *COURTS)
    for d in [os.path.join(WEB, h) for h in homes] + [SRC]:
        os.makedirs(d, exist_ok=True)
    jobs = [j for c in COURTS for j in jobs_for(c)]
    old = json.load(open(CACHE)) if os.path.exists(CACHE) else {}
    there = lambda e: all(os.path.exists(os.path.join(WEB, u.removeprefix("/art/"))) for u in e["src"].values())
    new = {}
    with ProcessPoolExecutor(max_workers=4) as pool:  # half the cores: leaves the Mac usable
        todo = []
        for home, name, fn, a in jobs:
            key, k = f"{home}/{name}", stamp(fn, a)
            hit = old.get(key)
            new[key] = hit if hit and hit["stamp"] == k and there(hit["entry"]) else {"stamp": k}
            if "entry" not in new[key]:
                todo.append((key, pool.submit(fn, *a)))
        for key, d in todo:
            new[key]["entry"] = d.result()
    m = {h: {name: new[f"{h}/{name}"]["entry"] for home, name, _, _ in jobs if home == h} for h in homes}
    for c in COURTS:
        for k, (_, _, u) in CRESTS.items():
            for side in ("top", "bottom"):
                m[c][f"crest-{k}-{side}"]["line"] = round(0.85 * u, 2)
    json.dump(new, open(CACHE, "w"))
    print(f"{len(todo)} of {len(jobs)} assets rebuilt")
    for c in COURTS:
        if set(m[c]) != set(m["crimson"]):
            raise SystemExit(f"{c}: pieces differ from Crimson: {sorted(set(m[c]) ^ set(m['crimson']))}")
        for name, e in m[c].items():
            if e.get("seam", 0) > 12:
                raise SystemExit(f"{c} {name}: visible seam where rail meets corner ({e['seam']}/255)")
    used = {u for h in m.values() for e in h.values() for u in e["src"].values()}
    for d, _, files in os.walk(WEB):  # generated files that nothing refers to any more
        for f in files:
            if "@" in f and "/art/" + os.path.relpath(os.path.join(d, f), WEB) not in used:
                os.remove(os.path.join(d, f))
    for c in COURTS:
        manifest(c, "export const art = " + json.dumps({k: lean(e) for k, e in m[c].items()}) + ";\n")
    previews = {c: {"frame-s": lean(m[c]["frame-s"]), "crest-s-top": lean(m[c]["crest-s-top"]), "medallion": lean(m[c][f"medallion-{s}"])} for c, s in COURTS.items()}
    manifest("shared", "export const shared = " + json.dumps({k: lean(e) for k, e in m["shared"].items()}) + ";\n/** What the card of each court shows before it is chosen. */\nexport const previews = " + json.dumps(previews) + ";\n")
    # a screen fetches one density of each piece: the largest it can use
    need = lambda e, d: e["bytes"][max((k for k in e["bytes"] if int(k[-1]) <= d), default=min(e["bytes"]))]
    for c in COURTS:
        sizes = [sum(need(e, d) for h in ("shared", c) for e in m[h].values()) for d in (1, 2, 3)]
        print(f"{c}: {len(m[c])} pieces and {len(m['shared'])} shared;", " ".join(f"{d}x {v / 1048576:.2f} MB" for d, v in zip((1, 2, 3), sizes)))
        if max(sizes) > LIMIT:
            raise SystemExit(f"{c}: {max(sizes)} bytes for one device; the limit is {LIMIT}")


if __name__ == "__main__":
    main()
