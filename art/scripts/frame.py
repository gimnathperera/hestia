"""Frame family: carved corners with repeating vine rails, and leaf crests.

L  panels and dialogs, shipped as `frame-m`: flowered corners on a dark ground
S  ritual rows: acanthus wreaths the rounded ends, so a medallion nests inside
B  buttons: the same end in a simpler cut that stays crisp when small

Each frame is drawn with three rail tiles between its corners; process.py keeps
the middle one, whose ends are far from any corner ornament.
usage: Blender -b -P frame.py -- <L|S|B|crest-top|crest-bottom|crest-s-top|crest-s-bottom> [px_per_unit] [samples]
"""
import math
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *  # noqa: E402,F403
from foliage import *  # noqa: E402,F403

# corner width and height, tile, rail centre from the outer edge, corner radius, half the rail's width
SPEC = {
    "L": dict(cx=2.00, cy=2.00, T=0.48, e=0.70, R=0.0, w=0.085),
    "S": dict(cx=0.84, cy=0.54, T=0.24, e=0.19, R=0.33, w=0.042),
    "B": dict(cx=0.58, cy=0.37, T=0.16, e=0.13, R=0.22, w=0.026),
}


def rails(s, dark, size, W, H):
    """Mouldings and vine run unbroken round the frame, so corner and tile always meet."""
    q = SPEC[size]
    e, T, R, w = q["e"], q["T"], q["R"], q["w"]

    def loop(off):
        x0, x1, y0, y1, r = e + off, W - e - off, e + off, H - e - off, max(0.002, R - off)
        out = []
        for cx, cy, a in ((x1 - r, y0 + r, -90), (x1 - r, y1 - r, 0), (x0 + r, y1 - r, 90), (x0 + r, y0 + r, 180)):
            t = np.radians(np.linspace(a, a + 90, 40 if R else 3))
            out.append(np.column_stack([cx + r * np.cos(t), cy + r * np.sin(t)]))
        P = np.vstack(out + [out[0][:1]])
        d = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))])
        t = np.linspace(0, d[-1], 1400)[:-1]
        return np.column_stack([np.interp(t, d, P[:, 0]), np.interp(t, d, P[:, 1])])

    # a stout outer roll, a brighter inner one, a fillet inside each
    for off, r, z in ((-w, 0.26, 0.30), (w, 0.34, 0.42), (-w * 0.52, 0.10, 0.12), (w * 0.44, 0.10, 0.12)):
        tube(s, loop(off), r * w, z * w, close=True)
    a, b = loop(-w * 0.95), loop(w * 0.95)
    dark.grid(np.stack([np.column_stack([a, np.full(len(a), -0.1 * w)]), np.column_stack([b, np.full(len(b), -0.1 * w)])]), close_v=True)
    if size == "B":
        return
    # the vine: one wave to a tile, a leaf thrown into each hollow
    amp, m = 0.24 * w, 26
    for vertical in (False, True):
        long, c0 = (H, q["cy"]) if vertical else (W, q["cx"])
        lo = e + (R * 0.7 if R else w * 1.5)
        n0 = math.floor((lo - c0) / T)
        n1 = math.ceil((long - lo - c0) / T)
        x = np.linspace(max(lo, c0 + n0 * T), min(long - lo, c0 + n1 * T), (n1 - n0) * m)
        wave = amp * np.sin(TAU * (x - c0) / T)
        for level in (e, (W if vertical else H) - e):
            P = np.column_stack([x, level + wave])
            tube(s, P[:, ::-1] if vertical else P, 0.085 * w, 0.10 * w, seg=10)
            for i in range(n0 * 2, n1 * 2):
                x0 = c0 + (i + 0.02) * T / 2
                if x0 < lo or x0 + T * 0.4 > long - lo:
                    continue
                sg = 1 if i % 2 == 0 else -1
                for da, L in ((-0.10, 0.36), (-0.75, 0.24)):
                    base = (x0, level)
                    ang = sg * da
                    if vertical:
                        base, ang = base[::-1], math.pi / 2 - ang
                    leaflet(s, base, ang, L * T, 0.52 * w, bend=(-1 if vertical else 1) * -sg * 0.5, z=0.02 * w, h=0.34 * w, arch=0.10 * w, tip=0.6, nu=16, nv=11)


SWAP = np.array([[0, 1, 0], [1, 0, 0], [0, 0, 1.0]])


def disc(c, rx, ry=None, n=90):
    a = np.linspace(0, TAU, n, endpoint=False)
    w = 1 + 0.05 * np.sin(7 * a) + 0.04 * np.sin(11 * a + 1)
    return np.column_stack([c[0] + rx * w * np.cos(a), c[1] + (ry or rx) * w * np.sin(a)])


def corner_L():
    """Origin where the rails cross; outward is negative."""
    g, d, seeds = Sculpt(), Sculpt(), Sculpt()
    arm, bedarm = Sculpt(), Sculpt()
    # running leaf that dies away along the rail
    frond(arm, spine((0.52, 0.0), 0.10, 0.66, bend=-0.25, hook=0.5), 0.25, left=(4, 0.9), right=(4, 0.9), z=0.05, h=0.050, end=0.95, reach=0.46, knob=0.7)
    # broad leaf thrown outwards over the rail
    frond(arm, spine((0.12, -0.08), -0.55, 1.02, bend=0.85, hook=-3.0, p=3.6), 0.50, left=(3, 0.42), right=(5, 0.86), z=0.09, h=0.085, rise=0.07, reach=0.46, body=0.30)
    # its answer, rolled into the panel
    frond(arm, spine((0.14, 0.05), 0.50, 0.74, bend=-0.45, hook=3.3, p=3.2), 0.34, left=(4, 0.80), right=(3, 0.42), z=0.10, h=0.07, rise=0.06, reach=0.46)
    # a leaf rising outside the flower
    frond(arm, spine((0.05, -0.17), -1.25, 0.46, bend=0.35, hook=-2.4, p=3.2), 0.32, left=(3, 0.8), right=(3, 0.8), z=0.12, h=0.065, rise=0.05, reach=0.5)
    ground(bedarm, disc((0.42, -0.02), 0.44, 0.15), 0.012)
    for M in (np.eye(3), SWAP):
        g.merge(arm, M)
        d.merge(bedarm, M)
    frond(g, spine((-0.08, -0.08), math.radians(225), 0.44), 0.38, left=(3, 0.9), right=(3, 0.9), z=0.13, h=0.065, end=1.0, reach=0.55, knob=0, peak=True)
    frond(g, spine((0.06, 0.06), math.radians(45), 0.38), 0.20, left=(4, 0.9), right=(4, 0.9), z=0.07, h=0.045, end=1.0, knob=0, peak=True)
    ground(d, disc((0, 0), 0.36), 0.02)
    flower(g, seeds, (0, 0), 0.235, z=0.23, turn=0.2, h=0.06)
    return g, d, seeds


def corner_end(k, ribs, blossom):
    """Rounded end: a leafy stem climbs the curve from the middle of the side and breaks over the top."""
    g, d, seeds = Sculpt(), Sculpt(), Sculpt()
    R = 0.33
    arc = math.pi / 2 * (R - 0.065)
    climb = bow((0.0, R - 0.065), -math.pi / 2, [(arc, math.pi / 2 - 0.10), (0.10, -0.25), (0.13, -3.2)])
    frond(g, climb, 0.185, left=(3, 0.30), right=(ribs, 0.92), z=0.06, h=0.048, rise=0.03, end=0.92, reach=0.32, body=0.42)
    ball(g, (0.0, R - 0.065), 0.030, 0.06, nu=14, nv=20)  # a collar finishes the stem
    # a second leaf slips inside and runs on along the rail
    frond(g, bow((0.15, 0.10), -0.55, [(0.22, 0.62), (0.20, -0.10), (0.06, 0.6)]), 0.13, left=(3, 0.9), right=(3, 0.9), z=0.05, h=0.032, end=0.95, knob=0.8)
    # and one curls into the opening
    frond(g, bow((0.085, 0.13), -0.75, [(0.15, 0.45), (0.10, 2.9)]), 0.115, left=(3, 0.7), right=(2, 0.5), z=0.07, h=0.030, knob=0.9)
    if blossom:
        flower(g, seeds, (0.055, 0.105), 0.082, z=0.13, turn=0.3, h=0.030)
    S = np.diag([k, k, k])
    out = Sculpt()
    out.merge(g, S)
    more = Sculpt()
    if blossom:
        more.merge(seeds, S)
    return out, d, more


def crest(small):
    """Palmette over a pair of rolled leaves, with flowers riding the rail on the large one."""
    g, d, seeds = Sculpt(), Sculpt(), Sculpt()
    up = math.pi / 2
    for deg, L, w, z in ((74, 0.50, 0.24, 0.05), (47, 0.56, 0.26, 0.09), (23, 0.62, 0.26, 0.13)):
        for sg in (-1, 1):
            a = up - sg * math.radians(deg)
            frond(g, spine((sg * 0.05, 0.0), a, L, bend=-sg * 0.25, hook=-sg * 1.5, p=3), w, left=(4, 0.9), right=(4, 0.9), z=z, h=0.06, rise=0.04, knob=0.8, end=0.9, reach=0.5)
    frond(g, spine((0, -0.02), up, 0.84), 0.46, left=(5, 0.95), right=(5, 0.95), z=0.20, h=0.075, end=0.84, reach=0.50, curl=0.05, knob=0, peak=True, wide=0.34)
    frond(g, spine((0, -0.02), -up, 0.30), 0.24, left=(2, 0.9), right=(2, 0.9), z=0.12, h=0.055, end=0.95, reach=0.6, knob=0, peak=True)
    half, hs = Sculpt(), Sculpt()
    frond(half, bow((0.04, 0.02), 0.45, [(0.30, -0.9), (0.22, -1.0), (0.24, -3.6)]), 0.26, left=(5, 0.95), right=(2, 0.4), z=0.17, h=0.06, rise=0.05)
    frond(half, bow((0.16, -0.02), 0.25, [(0.30, 0.20), (0.18, 0.1), (0.20, 3.0)]), 0.20, left=(4, 0.9), right=(3, 0.40), z=0.07, h=0.06, rise=0.04, reach=0.44)
    if not small:
        frond(half, bow((0.62, 0.0), 0.10, [(0.5, -0.1), (0.30, 0.5), (0.16, 2.6)]), 0.22, left=(5, 0.95), right=(4, 0.6), z=0.06, h=0.045)
        frond(half, spine((0.86, -0.02), -0.05, 0.66, hook=-0.6), 0.17, left=(4, 0.8), right=(4, 0.8), z=0.05, h=0.04, knob=0.6, end=0.95)
        flower(half, hs, (0.86, 0.0), 0.135, z=0.15, h=0.045)
    for sg in (-1, 1):
        M = np.diag([sg, 1, 1]).astype(float)
        g.merge(half, M)
        if hs.n:
            seeds.merge(hs, M)
    ball(g, (0, 0.0), 0.062, 0.30, flat=0.9, nu=20, nv=32)
    ground(d, disc((0, 0.04), 0.34, 0.20), 0.02)
    return g, d, seeds


def socket():
    """Empty seat for a wax seal: a beaded ring held by four small leaves."""
    g, d, beads = Sculpt(), Sculpt(), Sculpt()
    t = np.linspace(0, TAU, 160, endpoint=False)
    ring = lambda r: np.column_stack([r * np.cos(t), r * np.sin(t)])
    for r, w, z in ((0.282, 0.017, 0.03), (0.226, 0.013, 0.03), (0.206, 0.006, 0.01)):
        tube(g, ring(r), w, z, close=True)
    for i in range(28):
        a = TAU * (i + 0.5) / 28
        ball(beads, (0.254 * math.cos(a), 0.254 * math.sin(a)), 0.0135, 0.03, nu=10, nv=14)
    for i in range(4):
        a = math.pi / 4 + i * math.pi / 2
        c, s = math.cos(a), math.sin(a)
        for sg in (-1, 1):
            frond(g, bow((0.262 * c, 0.262 * s), a + sg * 1.25, [(0.10, -sg * 0.5), (0.05, sg * 1.6)]), 0.055, left=(3, 0.9), right=(3, 0.9), z=0.05, h=0.016, end=0.95, knob=0.7)
        frond(g, spine((0.235 * c, 0.235 * s), a, 0.105), 0.085, left=(2, 0.9), right=(2, 0.9), z=0.07, h=0.018, end=0.9, reach=0.5, knob=0, peak=True)
    ground(d, disc((0, 0), 0.29, 0.29), -0.04)
    return g, d, beads


def emit(g, d, seeds, scale):
    g.emit("leaf", antique(scale=scale))
    if d.n:
        d.emit("ground", bed(scale=scale))
    if seeds.n:
        seeds.emit("seeds", antique("seeds", light=COURT["seeds"], scale=scale, cavity=0.06))


def main():
    a = script_args()
    size, ppu = a[0], float(a[1]) if len(a) > 1 else 200
    reset(int(a[2]) if len(a) > 2 else 48)
    if size == "socket":
        emit(*socket(), 0.35)
        camera(0, 0, 0.72, 0.72, ppu)
        render("socket.png")
        return
    if size.startswith("crest"):
        small = "-s-" in size
        flip = -1.0 if size.endswith("bottom") else 1.0
        M = np.diag([1, flip, 1.0])
        parts = []
        for q in crest(small):
            t = Sculpt()
            if q.n:
                t.merge(q, M)
            parts.append(t)
        emit(*parts, 0.8)
        camera(0, flip * 0.20, *((2.0, 1.3) if small else (3.4, 1.3)), ppu)
    else:
        q = SPEC[size]
        W, H = 2 * q["cx"] + 3 * q["T"], 2 * q["cy"] + 3 * q["T"]
        scale = {"L": 1.0, "S": 0.42, "B": 0.30}[size]
        B, D = Sculpt(), Sculpt()
        rails(B, D, size, W, H)
        B.emit("rails", antique("rails", scale=scale, even=True))
        G, Z = Sculpt(), Sculpt()
        g, d, seeds = {"L": corner_L, "S": lambda: corner_end(1.0, 6, True), "B": lambda: corner_end(0.667, 5, False)}[size]()
        for sx, x in ((1, q["e"]), (-1, W - q["e"])):
            for sy, y in ((1, q["e"]), (-1, H - q["e"])):
                M = np.diag([sx, sy, 1.0])
                for part, to in ((g, G), (d, D), (seeds, Z)):
                    if part.n:
                        to.merge(part, M, (x, y, 0))
        emit(G, D, Z, scale)
        camera(W / 2, H / 2, W, H, ppu)
    render(f"frame-{size}.png")


main()
