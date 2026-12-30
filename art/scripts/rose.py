"""Rose window for N rituals, rendered fully lit and fully dark.

The app reveals the lit image one sector at a time, so the glow each petal
throws on the surrounding gold is real.
usage: Blender -b -P rose.py -- <petals> <lit|dark> [px_per_unit] [samples] [normals]
"""
import math
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *  # noqa: E402,F403


def lancet(r0, r1, half, n=96):
    """Gothic light along +X: narrow foot, widest above centre, pointed arch head."""
    m = n // 2
    k = np.linspace(0, 1, m)
    foot = np.sin(np.clip(k / 0.66, 0, 1) * np.pi / 2) ** 0.72
    head = np.sqrt(np.clip(1 - (np.clip((k - 0.66) / 0.34, 0, 1)) ** 1.75, 0, 1))
    w = half * np.minimum(foot, 1) * head
    x = r0 + (r1 - r0) * k
    up = np.column_stack([x, w])
    return np.vstack([up, up[-2:0:-1] * [1, -1]])


def pane(s, outline, z=0.0):
    c = outline.mean(0)
    rows = [np.column_stack([c + (outline - c) * f, np.full(len(outline), z + 0.035 * (1 - f * f))])
            for f in (0.001, 0.35, 0.7, 1.0)]
    s.grid(np.stack(rows), close_v=True)


def main():
    a = script_args()
    N, lit = int(a[0]), a[1] == "lit"
    ppu = float(a[2]) if len(a) > 2 else 200
    reset(int(a[3]) if len(a) > 3 else 48)
    g, glass, back, r = Sculpt(), Sculpt(), Sculpt(), Sculpt()
    c = (0, 0)
    per = max(1, round(20 / N))            # lancets in each ritual's sector
    outer = N * per
    inner = N * max(1, round(15 / N))

    lathe(back, c, [(0.0, -0.06), (1.72, -0.06)])

    def place(outline, ang):
        m = rot(ang)[:2, :2]
        return outline @ m.T

    pitch = TAU / outer
    half = 1.42 * math.tan(pitch / 2) * 0.90
    for i in range(outer):
        ang = math.pi / 2 - (i + 0.5) * pitch
        o = lancet(1.00, 1.69, half)
        pane(glass, place(o, ang))
        tube(g, place(o, ang), 0.021, 0.045, close=True)
        tube(g, place(lancet(1.10, 1.625, half * 0.74), ang), 0.0085, 0.045, close=True)
        tip = ang + pitch / 2                # cusp between neighbouring heads
        p = (1.60 * math.cos(tip), 1.60 * math.sin(tip))
        ball(glass, p, 0.042, -0.01, flat=0.5)
        ring(g, p, 0.049, 0.011, 0.04, n=40)
        q = (1.08 * math.cos(tip), 1.08 * math.sin(tip))
        leaflet(g, q, tip, 0.34, 0.040, z=0.03, h=0.03, arch=0.02)
    ip = TAU / inner
    ih = 0.77 * math.tan(ip / 2) * 0.90
    for i in range(inner):
        ang = math.pi / 2 - (i + 0.5) * ip
        o = lancet(0.47, 0.90, ih)
        pane(glass, place(o, ang))
        tube(g, place(o, ang), 0.020, 0.045, close=True)
    for i in range(N):                       # stout mullions divide the rituals
        ang = math.pi / 2 - i * TAU / N
        d = np.array([math.cos(ang), math.sin(ang)])
        tube(g, np.linspace(d * 0.45, d * 1.74, 30), 0.027, 0.075)
        for R in (0.94, 1.40):
            ball(g, d * R, 0.055, 0.10)
            ring(g, d * R, 0.066, 0.011, 0.085, n=40)

    lathe(g, c, [(1.70, -0.05), (1.705, 0.09), (1.735, 0.13), (1.77, 0.10), (1.79, 0.05), (1.875, 0.05),
                 (1.90, 0.10), (1.935, 0.13), (1.97, 0.10), (1.985, 0.0), (1.99, -0.2)], nv=260)
    bead_ring(g, c, 1.832, 0.034, 108, 0.07)
    ring(g, c, 0.94, 0.027, 0.06)
    lathe(g, c, [(0.0, 0.03), (0.33, 0.03), (0.345, 0.10), (0.37, 0.13), (0.40, 0.10), (0.415, 0.06),
                 (0.44, 0.07), (0.455, 0.05), (0.46, -0.1)])
    bead_ring(g, c, 0.425, 0.015, 60, 0.08)
    lathe(back, c, [(0.0, 0.06), (0.30, 0.055), (0.335, 0.04)])

    for i in range(8):                       # compass: four great points, four lesser
        ang = i * TAU / 8 + math.pi / 2
        d = (math.cos(ang), math.sin(ang))
        if i % 2 == 0:
            for sg in (-1, 1):
                off = ang + sg * 0.13
                acanthus(g, (1.90 * math.cos(off), 1.90 * math.sin(off)), ang + sg * 0.95, 0.34, 0.15,
                         pairs=4, bend=-sg * 0.7, z=0.05, h=0.04)
            leaflet(g, (d[0] * 1.88, d[1] * 1.88), ang, 0.62, 0.15, z=0.09, h=0.08, arch=0.03, tip=0.42)
            ring(g, (d[0] * 1.93, d[1] * 1.93), 0.070, 0.014, 0.19, n=40)
            ball(r, (d[0] * 1.93, d[1] * 1.93), 0.064, 0.18, flat=0.8)
        else:
            leaflet(g, (d[0] * 1.95, d[1] * 1.95), ang, 0.26, 0.13, z=0.04, h=0.05, arch=0.03)

    g.emit("gold", gold())
    glass.emit("glass", stained_glass("glass", lit))
    back.emit("lead", gold("bronze", light=[c * 0.05 for c in COURT["gold"][0]] if NAME != "crimson" else (0.055, 0.026, 0.014), patina=(0.008, 0.003, 0.002), rough=0.5))
    r.emit("gem", gem())
    camera(0, 0, 5.2, 5.2, ppu)
    render(f"rose-{N}-{a[1]}.png")
    if "normals" in a:
        render_normals(f"rose-{N}.n.png")


main()
